'use server'

import { revalidatePath } from 'next/cache'
import { groupPath } from '../../data/groups'
import { parseAnnouncementForm, type AnnouncementFormResult } from '../../lib/announcementForm'
import { createAnnouncement, deleteAnnouncement, updateAnnouncement } from '../../lib/announcements'
import { announcementPosted } from '../../lib/groupNotifications'
import { getGroupManagerId } from '../../lib/groupManager'
import { assertText, isUuid } from '../../lib/ids'
import { loadAnnouncements } from '../../lib/membersOnly'
import { canManageAnnouncements } from '../../lib/viewer'
import type { AnnouncementFeed } from '../../types/group'

/** The signed-in User's id when they may manage the Group's Announcements, otherwise why not. */
function getManagerId(groupId: string) {
  return getGroupManagerId(groupId, canManageAnnouncements, 'Announcements')
}

/** Owner or Site Admin: posts an Announcement to the Group and notifies its Members, then refreshes its Group page. */
export async function postAnnouncement(groupId: string, formData: FormData): Promise<AnnouncementFormResult> {
  assertText(groupId)
  const manager = await getManagerId(groupId)
  if ('error' in manager) return { errors: { form: manager.error } }

  const parsed = parseAnnouncementForm(formData)
  if (!parsed.ok) return { errors: parsed.errors }

  const id = await createAnnouncement(groupId, manager.userId, parsed.announcement)
  await announcementPosted(groupId, manager.userId, { id, ...parsed.announcement })
  revalidatePath(groupPath(groupId))
  return { errors: {} }
}

/** Owner or Site Admin: saves changes to one of the Group's Announcements, then refreshes its Group page. */
export async function editAnnouncement(groupId: string, id: string, formData: FormData): Promise<AnnouncementFormResult> {
  assertText(groupId, id)
  const manager = await getManagerId(groupId)
  if ('error' in manager) return { errors: { form: manager.error } }

  const parsed = parseAnnouncementForm(formData)
  if (!parsed.ok) return { errors: parsed.errors }

  const saved = isUuid(id) && (await updateAnnouncement(groupId, id, parsed.announcement))
  revalidatePath(groupPath(groupId))
  if (!saved) return { errors: { form: 'This Announcement was deleted. Refresh the page to see the latest.' } }
  return { errors: {} }
}

/**
 * Owner or Site Admin: deletes one of the Group's Announcements, then refreshes its Group page. An
 * error, with the reason, if it's already gone or the User may not delete it.
 */
export async function removeAnnouncement(groupId: string, id: string): Promise<void> {
  assertText(groupId, id)
  const manager = await getManagerId(groupId)
  if ('error' in manager) throw new Error(manager.error)
  const deleted = isUuid(id) && (await deleteAnnouncement(groupId, id))
  revalidatePath(groupPath(groupId))
  if (!deleted) throw new Error('That Announcement was already deleted.')
}

/**
 * Members, the Owner, and Site Admins: `limit` of the Group's Announcements after `after` (null:
 * from the newest), for the Group page as it scrolls or refreshes after a change. An error for
 * anyone else, who never sees Announcements.
 */
export async function fetchAnnouncements(groupId: string, after: string | null, limit: number): Promise<AnnouncementFeed> {
  assertText(groupId)
  if ((after !== null && typeof after !== 'string') || !Number.isFinite(limit)) throw new Error('Bad request.')
  const feed = await loadAnnouncements(groupId, after, limit)
  if (!feed) throw new Error('Only Members can see this Group’s Announcements.')
  return feed
}
