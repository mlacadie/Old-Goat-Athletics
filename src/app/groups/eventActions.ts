'use server'

import { revalidatePath } from 'next/cache'
import { groupPath } from '../../data/groups'
import { PAST_DATE_ERROR, parseEventForm, type EventFormResult } from '../../lib/eventForm'
import { createEvent, deleteEvent, getEvent, setCancelled, updateEvent, upcomingFrom } from '../../lib/events'
import { eventCancelled, eventChanged, eventPosted, eventRestored } from '../../lib/groupNotifications'
import { getGroupManagerId } from '../../lib/groupManager'
import { assertText, isUuid } from '../../lib/ids'
import { canManageEvents } from '../../lib/viewer'

const GONE = 'This Event was deleted. Refresh the page to see the latest.'

/** The signed-in User's id when they may manage the Group's Events, otherwise why not. */
function getManagerId(groupId: string) {
  return getGroupManagerId(groupId, canManageEvents, 'Events')
}

/** Owner or Site Admin: posts an Event to the Group and notifies its Members, then refreshes its Group page. */
export async function postEvent(groupId: string, formData: FormData): Promise<EventFormResult> {
  assertText(groupId)
  const manager = await getManagerId(groupId)
  if ('error' in manager) return { errors: { form: manager.error } }

  const parsed = parseEventForm(formData)
  if (!parsed.ok) return { errors: parsed.errors }
  // Only upcoming Events are shown, so a past one would save and then vanish. Deliberately lenient by
  // a day: this is yesterday in US Eastern time, so a Group behind Eastern can still post for its own
  // today. The dialog already refuses dates before the viewer's today.
  if (parsed.event.date < upcomingFrom()) return { errors: { date: PAST_DATE_ERROR } }

  const event = await createEvent(groupId, manager.userId, parsed.event)
  await eventPosted(groupId, manager.userId, event)
  revalidatePath(groupPath(groupId))
  return { errors: {} }
}

/**
 * Owner or Site Admin: saves changes to one of the Group's Events, then refreshes its Group page.
 * Notifies Members when the date, time, or location changed.
 */
export async function editEvent(groupId: string, id: string, formData: FormData): Promise<EventFormResult> {
  assertText(groupId, id)
  const manager = await getManagerId(groupId)
  if ('error' in manager) return { errors: { form: manager.error } }

  const parsed = parseEventForm(formData)
  if (!parsed.ok) return { errors: parsed.errors }
  // Only upcoming Events are shown, so a past one would save and then vanish. Deliberately lenient by
  // a day: this is yesterday in US Eastern time, so a Group behind Eastern can still post for its own
  // today. The dialog already refuses dates before the viewer's today.
  if (parsed.event.date < upcomingFrom()) return { errors: { date: PAST_DATE_ERROR } }

  const before = isUuid(id) ? await getEvent(groupId, id) : undefined
  const saved = before !== undefined && (await updateEvent(groupId, id, parsed.event))
  if (saved) await eventChanged(groupId, manager.userId, before, { ...before, ...parsed.event })
  revalidatePath(groupPath(groupId))
  if (!saved) return { errors: { form: GONE } }
  return { errors: {} }
}

/**
 * Owner or Site Admin: cancels one of the Group's Events (it stays listed, marked cancelled), or
 * restores a cancelled one, and notifies its Members, then refreshes its Group page. An error if it's
 * gone or not allowed.
 */
export async function setEventCancelled(groupId: string, id: string, cancelled: boolean): Promise<void> {
  assertText(groupId, id)
  // Server action arguments come from the browser, so check this is really true or false.
  if (typeof cancelled !== 'boolean') throw new Error('Bad request.')
  const manager = await getManagerId(groupId)
  if ('error' in manager) throw new Error(manager.error)
  if (!isUuid(id)) throw new Error(GONE)
  const changed = await setCancelled(groupId, id, cancelled)
  if (changed) await (cancelled ? eventCancelled : eventRestored)(groupId, manager.userId, changed)
  revalidatePath(groupPath(groupId))
  // Nothing to change is fine (someone else just did the same), unless the Event is gone.
  if (!changed && !(await getEvent(groupId, id))) throw new Error(GONE)
}

/**
 * Owner or Site Admin: deletes one of the Group's Events for good, then refreshes its Group page. To
 * Members, deleting one that was still on is the same as cancelling it, so they're notified. An error
 * if it's already gone or not allowed.
 */
export async function removeEvent(groupId: string, id: string): Promise<void> {
  assertText(groupId, id)
  const manager = await getManagerId(groupId)
  if ('error' in manager) throw new Error(manager.error)
  const deleted = isUuid(id) ? await deleteEvent(groupId, id) : undefined
  if (deleted && !deleted.cancelled) await eventCancelled(groupId, manager.userId, deleted)
  revalidatePath(groupPath(groupId))
  if (!deleted) throw new Error('That Event was already deleted.')
}
