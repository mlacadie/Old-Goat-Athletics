import 'server-only'
import { and, asc, eq, gte } from 'drizzle-orm'
import { getDb } from '../db'
import { events } from '../db/schema'
import type { GroupEvent } from '../types/group'
import { toDateKey, type DateKey } from './calendar'
import type { EventInput } from './eventForm'

/** The most upcoming Events a Group page loads. */
const MAX_UPCOMING_EVENTS = 200

const easternDateParts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
})

/**
 * Yesterday in US Eastern time. Events from then on count as upcoming on the server: Groups' local
 * days run up to a day behind Eastern, and the browser drops any that are past for its own today.
 */
export function upcomingFrom(now: Date = new Date()): DateKey {
  const parts = Object.fromEntries(easternDateParts.formatToParts(now).map((part) => [part.type, part.value]))
  return toDateKey(new Date(Number(parts.year), Number(parts.month) - 1, Number(parts.day) - 1))
}

/** "18:30" for the database's "18:30:00". */
function toTimeOfDay(time: string): string {
  return time.slice(0, 5)
}

/**
 * A Group's upcoming Events, soonest first, cancelled ones included. For Members only: called by
 * `getMembersOnlyContent`, never directly by a page.
 */
export async function listUpcomingEvents(groupId: string): Promise<GroupEvent[]> {
  const rows = await getDb()
    .select()
    .from(events)
    .where(and(eq(events.groupId, groupId), gte(events.date, upcomingFrom())))
    .orderBy(asc(events.date), asc(events.startTime), asc(events.createdAt))
    .limit(MAX_UPCOMING_EVENTS)
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    date: row.date,
    startTime: toTimeOfDay(row.startTime),
    endTime: row.endTime === null ? null : toTimeOfDay(row.endTime),
    location: row.location,
    description: row.description,
    cancelled: row.cancelled,
  }))
}

/** Posts an Event to a Group. Callers check the author may post there. */
export async function createEvent(groupId: string, authorId: string, input: EventInput): Promise<void> {
  await getDb().insert(events).values({ groupId, authorId, ...input })
}

/**
 * Changes one of a Group's Events: what the form holds (`input`) or whether it's cancelled.
 * Callers check the User may manage the Group. Returns false when the Group has no such Event.
 */
export async function updateEvent(
  groupId: string,
  id: string,
  changes: EventInput | { cancelled: boolean },
): Promise<boolean> {
  const updated = await getDb()
    .update(events)
    .set({ ...changes, updatedAt: new Date() })
    .where(and(eq(events.id, id), eq(events.groupId, groupId)))
    .returning({ id: events.id })
  return updated.length > 0
}

/** Deletes one of a Group's Events. Callers check the User may manage the Group. Returns false when there was none. */
export async function deleteEvent(groupId: string, id: string): Promise<boolean> {
  const deleted = await getDb()
    .delete(events)
    .where(and(eq(events.id, id), eq(events.groupId, groupId)))
    .returning({ id: events.id })
  return deleted.length > 0
}
