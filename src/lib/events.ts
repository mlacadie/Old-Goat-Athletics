import 'server-only'
import { and, asc, desc, eq, gte, lt, ne } from 'drizzle-orm'
import { getDb } from '../db'
import { events } from '../db/schema'
import type { EventsLoaded, GroupEvent } from '../types/group'
import { eventIsOver, type DateKey } from './calendar'
import { easternNow, easternYesterday } from './easternTime'
import type { EventInput } from './eventForm'

/** The most upcoming Events a Group page loads, and the most past ones (the newest). */
const MAX_UPCOMING_EVENTS = 200
const MAX_PAST_EVENTS = 200

/**
 * The earliest date that counts as upcoming on the server: yesterday in US Eastern time, since
 * Groups' local days run up to a day behind Eastern. The browser drops any past for its own today.
 */
export function upcomingFrom(now: Date = new Date()): DateKey {
  return easternYesterday(now)
}

const PACIFIC_BEHIND_EASTERN_MS = 3 * 60 * 60 * 1000

/**
 * Whether an Event is over, so there's nothing left to tell Members. Its times are the Group's local
 * time, in a time zone we don't know, so this waits until it's over in US Pacific time.
 */
export function isOverEverywhere(event: Pick<GroupEvent, 'date' | 'startTime' | 'endTime'>): boolean {
  const { today, time } = easternNow(new Date(Date.now() - PACIFIC_BEHIND_EASTERN_MS))
  return eventIsOver(event, today, time)
}

/** "18:30" for the database's "18:30:00". */
function toTimeOfDay(time: string): string {
  return time.slice(0, 5)
}

function toGroupEvent(row: typeof events.$inferSelect): GroupEvent {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    startTime: toTimeOfDay(row.startTime),
    endTime: row.endTime === null ? null : toTimeOfDay(row.endTime),
    location: row.location,
    description: row.description,
    cancelled: row.cancelled,
  }
}

/** One of a Group's Events, or undefined. Callers check the User may see it. */
export async function getEvent(groupId: string, id: string): Promise<GroupEvent | undefined> {
  const [row] = await getDb().select().from(events).where(and(eq(events.id, id), eq(events.groupId, groupId)))
  return row ? toGroupEvent(row) : undefined
}

/**
 * A Group's Events for its Group page, in date order, cancelled ones included: up to 200 upcoming ones
 * (from `upcomingFrom()` on) and the 200 newest before that, so the Calendar and the next two weeks can
 * step back to Past Events. `loaded` says where they stop when a limit cut some off. For Members only:
 * called by `getMembersOnlyContent`, never directly by a page.
 */
export async function listGroupEvents(groupId: string): Promise<{ events: GroupEvent[]; loaded: EventsLoaded }> {
  const from = upcomingFrom()
  const [past, upcoming] = await Promise.all([
    getDb()
      .select()
      .from(events)
      .where(and(eq(events.groupId, groupId), lt(events.date, from)))
      .orderBy(desc(events.date), desc(events.startTime), desc(events.createdAt))
      .limit(MAX_PAST_EVENTS),
    getDb()
      .select()
      .from(events)
      .where(and(eq(events.groupId, groupId), gte(events.date, from)))
      .orderBy(asc(events.date), asc(events.startTime), asc(events.createdAt))
      .limit(MAX_UPCOMING_EVENTS),
  ])
  return {
    events: [...past.reverse(), ...upcoming].map(toGroupEvent),
    loaded: {
      // `past` is oldest first now, so its first row is where the history stops.
      from: past.length === MAX_PAST_EVENTS ? past[0].date : null,
      until: upcoming.length === MAX_UPCOMING_EVENTS ? upcoming[upcoming.length - 1].date : null,
    },
  }
}

/** Posts an Event to a Group and returns it. Callers check the author may post there. */
export async function createEvent(groupId: string, authorId: string, input: EventInput): Promise<GroupEvent> {
  const [row] = await getDb().insert(events).values({ groupId, authorId, ...input }).returning()
  return toGroupEvent(row)
}

/**
 * Saves changes to one of a Group's Events. Callers check the User may manage the Group. Returns
 * false when the Group has no such Event.
 */
export async function updateEvent(groupId: string, id: string, input: EventInput): Promise<boolean> {
  const updated = await getDb()
    .update(events)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(events.id, id), eq(events.groupId, groupId)))
    .returning({ id: events.id })
  return updated.length > 0
}

/**
 * Cancels or restores one of a Group's Events. Callers check the User may manage the Group. Returns
 * the Event if this changed it, or undefined if it was already that way or there's no such Event.
 */
export async function setCancelled(groupId: string, id: string, cancelled: boolean): Promise<GroupEvent | undefined> {
  const [row] = await getDb()
    .update(events)
    .set({ cancelled, updatedAt: new Date() })
    .where(and(eq(events.id, id), eq(events.groupId, groupId), ne(events.cancelled, cancelled)))
    .returning()
  return row ? toGroupEvent(row) : undefined
}

/**
 * Deletes one of a Group's Events and returns what it was, or undefined when there was none. Callers
 * check the User may manage the Group.
 */
export async function deleteEvent(groupId: string, id: string): Promise<GroupEvent | undefined> {
  const [row] = await getDb()
    .delete(events)
    .where(and(eq(events.id, id), eq(events.groupId, groupId)))
    .returning()
  return row ? toGroupEvent(row) : undefined
}
