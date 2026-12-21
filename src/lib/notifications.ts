import 'server-only'
import { randomUUID } from 'node:crypto'
import { after } from 'next/server'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { getDb } from '../db'
import { groups, memberships, notifications, users } from '../db/schema'
import type { NotificationMessage } from '../types/notification'
import { getEmailConfig, MAX_EMAILS_PER_BATCH, sendBatch, type EmailConfig } from './email'
import { isOverEverywhere } from './events'
import { getGroup } from './groups'
import { renderNotificationEmail } from './notificationEmail'

/**
 * Notifications are queued in the database, one row per User, then sent right after the page responds.
 * Any that fail stay queued, and go out with the next Notification or the twice-daily job,
 * whichever comes first.
 */

interface NewNotification {
  groupId: string
  /** What it's about (see `notifications.source`). */
  source: string
  /** `members`: the Owner and every Member who hasn't muted the Group. `owner`: only the Owner. */
  audience: 'members' | 'owner'
  /** What it says, given the Group's name. */
  write: (groupName: string) => NotificationMessage | Promise<NotificationMessage>
  /** Whoever posted it. If they're in the audience, their email says it's their copy. */
  posterId?: string
  /** Skip it if the Group already had one from the same source in the last day. */
  oncePerDay?: boolean
}

/** Whether a queued Notification is recent enough to send. Resend also forgets batch keys after a day. */
const isFresh = sql`${notifications.createdAt} > now() - interval '24 hours'`

/** Nobody is sending it now: never picked up, or picked up a while ago by a sender that didn't finish. */
const isUnclaimed = sql`(${notifications.claimedAt} is null or ${notifications.claimedAt} < now() - interval '5 minutes')`

/**
 * Nothing newer has been said about the same thing (an Event changed or cancelled since), and an
 * Announcement hasn't been deleted. A deleted Event needs no check: deleting one sends a newer
 * Notification, whose own Event is already gone.
 */
const isCurrent = sql`not exists (
    select 1 from notifications newer
    where newer.group_id = ${notifications.groupId} and newer.source = ${notifications.source}
      and newer.created_at > ${notifications.createdAt}
  ) and (${notifications.source} not like 'announcement:%' or exists (
    select 1 from announcements a
    where a.group_id = ${notifications.groupId} and 'announcement:' || a.id::text = ${notifications.source}
  ))`

/** The most batches one run sends, so it always ends. */
const MAX_BATCHES_PER_RUN = 100

/** The wait between batches in one run, to stay under Resend's limit on requests per second. */
const BATCH_GAP_MS = 500

async function queueNotification(notification: NewNotification): Promise<void> {
  const { groupId, source, audience, write, posterId = '', oncePerDay = false } = notification
  const group = await getGroup(groupId)
  if (!group) return
  const message = await write(group.name)
  await getDb().execute(sql`
    insert into notifications (user_id, group_id, source, message, batch_key)
    select u.id, g.id, ${source}::text,
      ${JSON.stringify(message)}::jsonb || jsonb_build_object('isPosterCopy', u.id = ${posterId}),
      ${randomUUID()}::text || '-' || ((row_number() over (order by u.id) - 1) / ${MAX_EMAILS_PER_BATCH}::int)
    from groups g
    join users u on u.id = g.owner_id
      or (${audience === 'members'}::boolean and exists (
        select 1 from memberships m where m.group_id = g.id and m.user_id = u.id and not m.muted
      ))
    where g.id = ${groupId} and u.email_notifications and u.email is not null
      and not (${oncePerDay}::boolean and exists (
        select 1 from notifications n
        where n.group_id = g.id and n.source = ${source}::text and n.created_at > now() - interval '24 hours'
      ))
  `)
}

/**
 * Tells the Users concerned about something in a Group. Never throws: whatever it's about is already
 * saved, so a problem here mustn't look like that failed. Does nothing where email isn't set up.
 */
export async function notify(notification: NewNotification): Promise<void> {
  if (!getEmailConfig()) return
  try {
    await queueNotification(notification)
  } catch (error) {
    console.error('Couldn’t queue Notifications:', error)
    return
  }
  after(async () => {
    try {
      await sendQueuedNotifications()
    } catch (error) {
      console.error('Couldn’t send Notifications:', error)
    }
  })
}

/** Picks the oldest batch waiting to be sent, so no other sender takes it, and returns its key. */
async function claimBatch(): Promise<string | undefined> {
  const db = getDb()
  const next = db
    .select({ batchKey: notifications.batchKey })
    .from(notifications)
    .where(and(eq(notifications.status, 'queued'), isFresh, isUnclaimed))
    .orderBy(asc(notifications.createdAt), asc(notifications.batchKey))
    .limit(1)
  const [claimed] = await db
    .update(notifications)
    .set({ claimedAt: sql`now()` })
    .where(and(eq(notifications.batchKey, sql`(${next})`), eq(notifications.status, 'queued'), isUnclaimed))
    .returning({ batchKey: notifications.batchKey })
  return claimed?.batchKey
}

/**
 * What it takes to send a batch, and whether each one should still go: the User wants it, and it's
 * still current. Always in the same order, so a retry matches.
 */
function loadBatch(batchKey: string) {
  return getDb()
    .select({
      id: notifications.id,
      message: notifications.message,
      groupId: notifications.groupId,
      email: users.email,
      displayName: users.displayName,
      unsubscribeToken: users.unsubscribeToken,
      wanted: sql<boolean>`${users.emailNotifications} and (${groups.ownerId} = ${users.id} or coalesce(not ${memberships.muted}, false))`,
      current: sql<boolean>`${isCurrent}`,
    })
    .from(notifications)
    .innerJoin(users, eq(users.id, notifications.userId))
    .innerJoin(groups, eq(groups.id, notifications.groupId))
    .leftJoin(memberships, and(eq(memberships.userId, users.id), eq(memberships.groupId, groups.id)))
    .where(and(eq(notifications.batchKey, batchKey), eq(notifications.status, 'queued')))
    .orderBy(asc(notifications.id))
}

async function setStatus(ids: string[], status: 'sent' | 'failed' | 'skipped'): Promise<void> {
  if (ids.length === 0) return
  await getDb()
    .update(notifications)
    .set({ status, sentAt: status === 'sent' ? new Date() : null })
    .where(inArray(notifications.id, ids))
}

/**
 * Splits a refused batch into two, to be sent separately. One bad address fails its whole batch, so
 * halving until it's alone finds it in a few sends, and everyone else still gets theirs.
 */
async function splitBatch(ids: string[]): Promise<void> {
  const firstHalf = ids.slice(0, Math.ceil(ids.length / 2))
  await getDb()
    .update(notifications)
    .set({
      batchKey: sql`case when ${inArray(notifications.id, firstHalf)} then ${randomUUID()}::text else ${randomUUID()}::text end`,
      claimedAt: null,
    })
    .where(inArray(notifications.id, ids))
}

/** Sends one claimed batch. Returns false when there's no point sending any more for now. */
async function sendClaimedBatch(config: EmailConfig, batchKey: string): Promise<boolean> {
  const rows = await loadBatch(batchKey)
  const skipped: string[] = []
  const ids: string[] = []
  const emails = rows.flatMap(({ id, message, groupId, email, displayName, unsubscribeToken, wanted, current }) => {
    if (!wanted || !current || !email || (message.event && isOverEverywhere(message.event))) {
      skipped.push(id)
      return []
    }
    ids.push(id)
    const rendered = renderNotificationEmail(message, { to: config.testTo ?? email, groupId, unsubscribeToken })
    return config.testTo ? { ...rendered, subject: `[Test, for ${displayName}] ${rendered.subject}` } : rendered
  })
  await setStatus(skipped, 'skipped')
  if (emails.length === 0) return true

  const result = await sendBatch(config, emails, batchKey)
  if (result === 'sent') {
    await setStatus(ids, 'sent')
  } else if (result === 'refused' && ids.length === 1) {
    await setStatus(ids, 'failed')
  } else if (result === 'refused') {
    await splitBatch(ids)
  }
  return result !== 'stop'
}

/** Sends every Notification waiting in the queue, oldest first. */
export async function sendQueuedNotifications(): Promise<void> {
  const config = getEmailConfig()
  if (!config) return
  for (let batch = 0; batch < MAX_BATCHES_PER_RUN; batch += 1) {
    const batchKey = await claimBatch()
    if (!batchKey) return
    if (batch > 0) await new Promise((resolve) => setTimeout(resolve, BATCH_GAP_MS))
    if (!(await sendClaimedBatch(config, batchKey))) return
  }
}

/** Gives up on Notifications too old to send, and deletes ones from over a month ago. Run twice a day. */
export async function cleanUpNotifications(): Promise<void> {
  const db = getDb()
  await db
    .update(notifications)
    .set({ status: 'failed' })
    .where(and(eq(notifications.status, 'queued'), sql`not (${isFresh})`))
  await db.delete(notifications).where(sql`${notifications.createdAt} < now() - interval '30 days'`)
}
