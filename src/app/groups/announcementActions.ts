'use server'

import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { groupPath } from '../../data/groups'
import { parseAnnouncementForm, type AnnouncementFormResult } from '../../lib/announcementForm'
import { createAnnouncement, deleteAnnouncement, updateAnnouncement } from '../../lib/announcements'
import { getGroup } from '../../lib/groups'
import { canManageAnnouncements, getGroupRole, isSiteAdmin } from '../../lib/viewer'

const NOT_ALLOWED = 'Only the Group Owner or a Site Admin can post Announcements.'

/** Announcement ids are UUIDs; anything else can't be one, so it's refused before the database sees it. */
const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i

/**
 * The signed-in User's id when they own the Group or are a Site Admin, so may manage its
 * Announcements; otherwise the reason they can't.
 */
async function getManagerId(groupId: string): Promise<{ userId: string } | { error: string }> {
  const [{ userId }, siteAdmin, group] = await Promise.all([auth(), isSiteAdmin(), getGroup(groupId)])
  if (!userId) return { error: 'Sign in to post Announcements.' }
  if (!group) return { error: 'Group not found.' }
  // Only ownership matters here, so there's no need to look up a Membership.
  if (!canManageAnnouncements(getGroupRole(group, userId, false), siteAdmin)) return { error: NOT_ALLOWED }
  return { userId }
}

/** Owner or Site Admin: posts an Announcement to the Group, then refreshes its Group page. */
export async function postAnnouncement(groupId: string, formData: FormData): Promise<AnnouncementFormResult> {
  const manager = await getManagerId(groupId)
  if ('error' in manager) return { errors: { form: manager.error } }

  const parsed = parseAnnouncementForm(formData)
  if (!parsed.ok) return { errors: parsed.errors }

  await createAnnouncement(groupId, manager.userId, parsed.announcement)
  revalidatePath(groupPath(groupId))
  return { errors: {} }
}

/** Owner or Site Admin: saves changes to one of the Group's Announcements, then refreshes its Group page. */
export async function editAnnouncement(groupId: string, id: string, formData: FormData): Promise<AnnouncementFormResult> {
  const manager = await getManagerId(groupId)
  if ('error' in manager) return { errors: { form: manager.error } }

  const parsed = parseAnnouncementForm(formData)
  if (!parsed.ok) return { errors: parsed.errors }

  const saved = UUID.test(id) && (await updateAnnouncement(groupId, id, parsed.announcement))
  revalidatePath(groupPath(groupId))
  if (!saved) return { errors: { form: 'This Announcement was deleted. Refresh the page to see the latest.' } }
  return { errors: {} }
}

/**
 * Owner or Site Admin: deletes one of the Group's Announcements, then refreshes its Group page. An
 * error, with the reason, if it's already gone or the User may not delete it.
 */
export async function removeAnnouncement(groupId: string, id: string): Promise<void> {
  const manager = await getManagerId(groupId)
  if ('error' in manager) throw new Error(manager.error)
  const deleted = UUID.test(id) && (await deleteAnnouncement(groupId, id))
  revalidatePath(groupPath(groupId))
  if (!deleted) throw new Error('That Announcement was already deleted.')
}
