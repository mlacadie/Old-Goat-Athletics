'use server'

import { revalidatePath } from 'next/cache'
import { deleteGroup } from '../../lib/groups'
import { isSiteAdmin } from '../../lib/viewer'

/**
 * Site Admins only: deletes a Group and its Memberships, then refreshes the Admin page, the Groups
 * page, and Group pages. A Group that's already gone (another Site Admin deleted it, or the page was
 * stale) is an error, so the Site Admin hears about it.
 */
export async function deleteGroupAsAdmin(groupId: string): Promise<void> {
  if (!(await isSiteAdmin())) throw new Error('Only a Site Admin can delete Groups.')
  const deleted = await deleteGroup(groupId)
  revalidatePath('/admin')
  revalidatePath('/groups', 'layout')
  if (!deleted) throw new Error('That Group was already deleted.')
}
