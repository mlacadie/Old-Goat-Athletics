'use server'

import { revalidatePath } from 'next/cache'
import { groupReviewed } from '../../lib/groupNotifications'
import { approveGroup, deleteGroup, rejectGroup } from '../../lib/groups'
import { getCurrentUserId, isSiteAdmin } from '../../lib/viewer'

/** Refreshes everywhere a Group's status shows: the Admin page, the Groups page, Group pages, and My Groups. */
function revalidateGroupPages(): void {
  revalidatePath('/admin')
  revalidatePath('/groups', 'layout')
  revalidatePath('/profile/groups')
}

/**
 * Site Admins only: approves a pending (or rejected) Group, so it's listed on the Groups page and
 * Users can join it, and tells its Owner. An error if it's gone or already approved (another Site
 * Admin got there first).
 */
export async function approveGroupAsAdmin(groupId: string): Promise<void> {
  if (!(await isSiteAdmin())) throw new Error('Only a Site Admin can approve Groups.')
  const approved = await approveGroup(groupId)
  if (approved) await groupReviewed(groupId, 'approved')
  revalidateGroupPages()
  if (!approved) throw new Error('That Group is already approved, or was deleted.')
}

/**
 * Site Admins only: rejects a pending Group. It stays hidden from everyone but its Owner, whose Group
 * page and a Notification say it wasn't approved. An error unless it was still pending.
 */
export async function rejectGroupAsAdmin(groupId: string): Promise<void> {
  if (!(await isSiteAdmin())) throw new Error('Only a Site Admin can reject Groups.')
  const rejected = await rejectGroup(groupId)
  if (rejected) await groupReviewed(groupId, 'rejected')
  revalidateGroupPages()
  if (!rejected) throw new Error('That Group is no longer waiting for approval.')
}

/**
 * Site Admins only: deletes a Group and its Memberships, then refreshes the Admin page, the Groups
 * page, and Group pages. A Group that's already gone (another Site Admin deleted it, or the page was
 * stale) is an error, so the Site Admin hears about it.
 */
export async function deleteGroupAsAdmin(groupId: string): Promise<void> {
  const userId = await getCurrentUserId()
  if (!userId || !(await isSiteAdmin())) throw new Error('Only a Site Admin can delete Groups.')
  const deleted = await deleteGroup(groupId, { userId, siteAdmin: true })
  revalidateGroupPages()
  if (!deleted) throw new Error('That Group was already deleted.')
}
