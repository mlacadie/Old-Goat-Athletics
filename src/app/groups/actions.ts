'use server'

import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { parseGroupForm, type GroupFormResult } from '../../lib/groupForm'
import { groupPath } from '../../data/groups'
import { createGroup, getGroup, updateGroup } from '../../lib/groups'
import { addMembership, removeMembership } from '../../lib/memberships'
import { ensureUser } from '../../lib/users'
import { isSiteAdmin } from '../../lib/viewer'

/** The signed-in User's id. Joining and leaving are only offered to them, so anyone else is an error. */
async function requireUserId(): Promise<string> {
  const { userId } = await auth()
  if (!userId) throw new Error('Sign in to join or leave a Group.')
  return userId
}

/** Makes the signed-in User a Member of the Group, then refreshes the Groups page and Group pages. */
export async function joinGroup(groupId: string): Promise<void> {
  const userId = await requireUserId()
  await ensureUser(userId)
  await addMembership(userId, groupId)
  revalidatePath('/groups', 'layout')
}

/** Ends the signed-in User's Membership in the Group, then refreshes the Groups page and Group pages. */
export async function leaveGroup(groupId: string): Promise<void> {
  const userId = await requireUserId()
  await removeMembership(userId, groupId)
  revalidatePath('/groups', 'layout')
}

/** Adds a Group owned by the signed-in User, then opens its Group page. */
export async function addGroup(formData: FormData): Promise<GroupFormResult> {
  const { userId } = await auth()
  if (!userId) return { errors: { form: 'Sign in to add your Group.' } }

  const parsed = parseGroupForm(formData)
  if (!parsed.ok) return { errors: parsed.errors }

  // The Owner needs a row so they appear in their Group's Members list.
  await ensureUser(userId)
  const groupId = await createGroup(parsed.group, userId)
  redirect(groupPath(groupId))
}

/**
 * Saves changes to a Group by its Owner or a Site Admin, then opens its Group page. Bound to a Group
 * id by the edit page.
 */
export async function editGroup(groupId: string, formData: FormData): Promise<GroupFormResult> {
  const { userId } = await auth()
  if (!userId) return { errors: { form: 'Sign in to edit your Group.' } }

  const parsed = parseGroupForm(formData)
  if (!parsed.ok) return { errors: parsed.errors }

  const saved = await updateGroup(groupId, { userId, siteAdmin: await isSiteAdmin() }, parsed.group)
  if (!saved) return { errors: { form: 'Only the Group Owner or a Site Admin can edit this Group.' } }
  redirect(groupPath(groupId))
}

/**
 * Site Admins only: ends a Member's Membership in a Group, like Leave does for the Member themselves,
 * then refreshes the Groups page and Group pages. The Owner can't be removed, and removing someone
 * who isn't a Member is an error, so the Site Admin hears about it.
 */
export async function removeMember(groupId: string, memberId: string): Promise<void> {
  if (!(await isSiteAdmin())) throw new Error('Only a Site Admin can remove Members.')
  const group = await getGroup(groupId)
  if (!group) throw new Error('Group not found.')
  if (memberId === group.ownerId) throw new Error('The Group Owner can’t be removed.')
  const removed = await removeMembership(memberId, groupId)
  revalidatePath('/groups', 'layout')
  if (!removed) throw new Error('That User isn’t a Member of this Group.')
}
