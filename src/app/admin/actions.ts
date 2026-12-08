'use server'

import { revalidatePath } from 'next/cache'
import { deleteGroup } from '../../lib/groups'
import { isSiteAdmin } from '../../lib/viewer'

/**
 * Site Admins only: deletes a Group and its Memberships, then refreshes the Admin page, the Groups
 * page, and Group pages.
 */
export async function deleteGroupAsAdmin(groupId: string): Promise<void> {
  if (!(await isSiteAdmin())) throw new Error('Only a Site Admin can delete Groups.')
  await deleteGroup(groupId)
  revalidatePath('/admin')
  revalidatePath('/groups', 'layout')
}
