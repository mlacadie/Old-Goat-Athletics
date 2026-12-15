import 'server-only'
import { and, desc, eq } from 'drizzle-orm'
import { getDb } from '../db'
import { announcements } from '../db/schema'
import type { Announcement } from '../types/group'
import type { AnnouncementInput } from './announcementForm'

/** "Dec 14" in US Eastern time (see `addedDateFormat` in groups.ts for why a fixed zone). */
const monthDayFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' })
const yearFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric' })

/** "Dec 14" for this year's dates, "Dec 14, 2025" for older ones. Server-only, like all dates shown. */
function formatPostedDate(date: Date, now: Date): string {
  const monthDay = monthDayFormat.format(date)
  const year = yearFormat.format(date)
  return year === yearFormat.format(now) ? monthDay : `${monthDay}, ${year}`
}

/** A safety limit on how many Announcements one Group page loads, far more than a Group posts. */
const MAX_ANNOUNCEMENTS = 500

/**
 * A Group's Announcements, newest first (up to `MAX_ANNOUNCEMENTS`). For Members only: called by
 * `getMembersOnlyContent`, never directly by a page.
 */
export async function listAnnouncements(groupId: string): Promise<Announcement[]> {
  const rows = await getDb()
    .select()
    .from(announcements)
    .where(eq(announcements.groupId, groupId))
    .orderBy(desc(announcements.createdAt), desc(announcements.id))
    .limit(MAX_ANNOUNCEMENTS)
  const now = new Date()
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    date: formatPostedDate(row.createdAt, now),
    edited: row.editedAt !== null,
  }))
}

/** Posts an Announcement to a Group. Callers check the author may post there. */
export async function createAnnouncement(groupId: string, authorId: string, input: AnnouncementInput): Promise<void> {
  await getDb().insert(announcements).values({ groupId, authorId, ...input })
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
