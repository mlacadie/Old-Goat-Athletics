import 'server-only'
import { and, count, desc, eq, sql } from 'drizzle-orm'
import { getDb } from '../db'
import { announcements } from '../db/schema'
import { ANNOUNCEMENT_LIFETIME_MONTHS, ANNOUNCEMENTS_PAGE_SIZE } from '../data/announcements'
import type { AnnouncementFeed } from '../types/group'
import type { AnnouncementInput } from './announcementForm'
import { isUuid } from './ids'

/** The most Announcements one request returns, however many it asks for. */
const MAX_PAGE = 200

/** "Dec 14" in US Eastern time (see `addedDateFormat` in groups.ts for why a fixed zone). */
const monthDayFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' })
const yearFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric' })

/** How recently an Announcement was posted to be marked New: the last 24 hours. */
const NEW_ANNOUNCEMENT_MS = 24 * 60 * 60 * 1000

/** "Dec 14" for this year's dates, "Dec 14, 2025" for older ones. Server-only, like all dates shown. */
function formatPostedDate(date: Date, now: Date): string {
  const monthDay = monthDayFormat.format(date)
  const year = yearFormat.format(date)
  return year === yearFormat.format(now) ? monthDay : `${monthDay}, ${year}`
}

/** Announcements older than this are hidden at once and deleted by the daily clean-up. */
const isCurrent = sql`${announcements.createdAt} >= now() - make_interval(months => ${ANNOUNCEMENT_LIFETIME_MONTHS}::int)`

/**
 * Where the next page of a Group's Announcements starts: the last one shown, as its exact posting
 * time (Postgres's own text, microseconds included; a JS Date would round them away) and id.
 */
interface Cursor {
  createdAt: string
  id: string
}

const CURSOR_TIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d{1,6})?[+-]\d{2}(:\d{2})?$/

function encodeCursor(cursor: Cursor): string {
  return `${cursor.createdAt}|${cursor.id}`
}

/** The cursor in `value`, or null when it isn't one this file made. */
function decodeCursor(value: string): Cursor | null {
  const [createdAt, id, extra] = value.split('|')
  if (extra !== undefined || !id || !CURSOR_TIME.test(createdAt) || !isUuid(id)) return null
  return { createdAt, id }
}

/**
 * A page of a Group's current Announcements (the last `ANNOUNCEMENT_LIFETIME_MONTHS` months), newest
 * first: the first `limit`, or the `limit` after `after` (a `nextCursor` from an earlier page), plus
 * where the next page starts and how many there are in all. An unknown cursor starts from the top.
 * For Members only: callers go through the members-only gate (membersOnly.ts).
 */
export async function listAnnouncements(
  groupId: string,
  { after = null, limit = ANNOUNCEMENTS_PAGE_SIZE }: { after?: string | null; limit?: number } = {},
): Promise<AnnouncementFeed> {
  const cursor = after === null ? null : decodeCursor(after)
  const pageSize = Math.min(Math.max(Math.floor(limit), 1), MAX_PAGE)
  const db = getDb()
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: announcements.id,
        title: announcements.title,
        body: announcements.body,
        createdAt: announcements.createdAt,
        createdAtText: sql<string>`${announcements.createdAt}::text`,
        editedAt: announcements.editedAt,
      })
      .from(announcements)
      .where(
        and(
          eq(announcements.groupId, groupId),
          isCurrent,
          cursor === null
            ? undefined
            : sql`(${announcements.createdAt}, ${announcements.id}) < (${cursor.createdAt}::timestamptz, ${cursor.id}::uuid)`,
        ),
      )
      .orderBy(desc(announcements.createdAt), desc(announcements.id))
      // One extra row says whether there's another page.
      .limit(pageSize + 1),
    db.select({ total: count() }).from(announcements).where(and(eq(announcements.groupId, groupId), isCurrent)),
  ])
  const page = rows.slice(0, pageSize)
  const last = page.at(-1)
  const now = new Date()
  return {
    items: page.map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      date: formatPostedDate(row.createdAt, now),
      isNew: now.getTime() - row.createdAt.getTime() < NEW_ANNOUNCEMENT_MS,
      edited: row.editedAt !== null,
    })),
    nextCursor: rows.length > pageSize && last ? encodeCursor({ createdAt: last.createdAtText, id: last.id }) : null,
    total,
  }
}

/** Posts an Announcement to a Group and returns its id. Callers check the author may post there. */
export async function createAnnouncement(groupId: string, authorId: string, input: AnnouncementInput): Promise<string> {
  const [row] = await getDb()
    .insert(announcements)
    .values({ groupId, authorId, ...input })
    .returning({ id: announcements.id })
  return row.id
}

/**
 * Saves changes to one of a Group's Announcements and marks it edited. Callers check the User may
 * manage the Group. Returns false when the Group has no such Announcement (e.g. it was deleted).
 */
export async function updateAnnouncement(groupId: string, id: string, input: AnnouncementInput): Promise<boolean> {
  const updated = await getDb()
    .update(announcements)
    .set({ ...input, editedAt: new Date() })
    .where(and(eq(announcements.id, id), eq(announcements.groupId, groupId)))
    .returning({ id: announcements.id })
  return updated.length > 0
}

/**
 * Deletes one of a Group's Announcements. Callers check the User may manage the Group. Returns
 * false when the Group has no such Announcement.
 */
export async function deleteAnnouncement(groupId: string, id: string): Promise<boolean> {
  const deleted = await getDb()
    .delete(announcements)
    .where(and(eq(announcements.id, id), eq(announcements.groupId, groupId)))
    .returning({ id: announcements.id })
  return deleted.length > 0
}

/**
 * Deletes every Announcement older than `ANNOUNCEMENT_LIFETIME_MONTHS` months, from every Group.
 * Run daily by the clean-up job (app/api/cron/delete-old-announcements). Returns how many it deleted.
 */
export async function deleteExpiredAnnouncements(): Promise<number> {
  const deleted = await getDb()
    .delete(announcements)
    .where(sql`not (${isCurrent})`)
    .returning({ id: announcements.id })
  return deleted.length
}
