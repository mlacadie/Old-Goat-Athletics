'use server'

import { revalidatePath } from 'next/cache'
import { groupPath } from '../../data/groups'
import { PAST_DATE_ERROR, parseEventForm, type EventFormResult } from '../../lib/eventForm'
import { createEvent, deleteEvent, updateEvent, upcomingFrom } from '../../lib/events'
import { getGroupManagerId } from '../../lib/groupManager'
import { isUuid } from '../../lib/ids'
import { canManageEvents } from '../../lib/viewer'

const GONE = 'This Event was deleted. Refresh the page to see the latest.'

/** The signed-in User's id when they may manage the Group's Events, otherwise why not. */
function getManagerId(groupId: string) {
  return getGroupManagerId(groupId, canManageEvents, 'Events')
}

/** Owner or Site Admin: posts an Event to the Group, then refreshes its Group page. */
export async function postEvent(groupId: string, formData: FormData): Promise<EventFormResult> {
  const manager = await getManagerId(groupId)
  if ('error' in manager) return { errors: { form: manager.error } }

  const parsed = parseEventForm(formData)
  if (!parsed.ok) return { errors: parsed.errors }
  // Only upcoming Events are shown, so one dated in the past would save and then vanish.
  if (parsed.event.date < upcomingFrom()) return { errors: { date: PAST_DATE_ERROR } }

  await createEvent(groupId, manager.userId, parsed.event)
  revalidatePath(groupPath(groupId))
  return { errors: {} }
}

/** Owner or Site Admin: saves changes to one of the Group's Events, then refreshes its Group page. */
export async function editEvent(groupId: string, id: string, formData: FormData): Promise<EventFormResult> {
  const manager = await getManagerId(groupId)
  if ('error' in manager) return { errors: { form: manager.error } }

  const parsed = parseEventForm(formData)
  if (!parsed.ok) return { errors: parsed.errors }
  // Only upcoming Events are shown, so one dated in the past would save and then vanish.
  if (parsed.event.date < upcomingFrom()) return { errors: { date: PAST_DATE_ERROR } }

  const saved = isUuid(id) && (await updateEvent(groupId, id, parsed.event))
  revalidatePath(groupPath(groupId))
  if (!saved) return { errors: { form: GONE } }
  return { errors: {} }
}

/**
 * Owner or Site Admin: cancels one of the Group's Events (it stays listed, marked cancelled), or
 * restores a cancelled one, then refreshes its Group page. An error if it's gone or not allowed.
 */
export async function setEventCancelled(groupId: string, id: string, cancelled: boolean): Promise<void> {
  // Server action arguments come from the browser, so check this is really true or false.
  if (typeof cancelled !== 'boolean') throw new Error('Bad request.')
  const manager = await getManagerId(groupId)
  if ('error' in manager) throw new Error(manager.error)
  const saved = isUuid(id) && (await updateEvent(groupId, id, { cancelled }))
  revalidatePath(groupPath(groupId))
  if (!saved) throw new Error(GONE)
}

/**
 * Owner or Site Admin: deletes one of the Group's Events for good, then refreshes its Group page. An
 * error if it's already gone or not allowed.
 */
export async function removeEvent(groupId: string, id: string): Promise<void> {
  const manager = await getManagerId(groupId)
  if ('error' in manager) throw new Error(manager.error)
  const deleted = isUuid(id) && (await deleteEvent(groupId, id))
  revalidatePath(groupPath(groupId))
  if (!deleted) throw new Error('That Event was already deleted.')
}
