'use server'

import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { parseGroupForm, type GroupFormResult } from '../../lib/groupForm'
import { parseGroupImage, type ImageChange } from '../../lib/groupImage'
import { groupPath } from '../../data/groups'
import { joinRequested } from '../../lib/groupNotifications'
import { createGroup, deleteGroup, getGroup, updateGroup } from '../../lib/groups'
import { deleteImage, storeImage } from '../../lib/imageStore'
import {
  acceptInvite,
  addJoinRequest,
  approveJoinRequest,
  removeJoinRequest,
  resetInviteToken,
} from '../../lib/joinRequests'
import { addMembership, removeMembership } from '../../lib/memberships'
import { ensureUser } from '../../lib/users'
import { canEditGroup, canManageRequests, canSetVisibility, getGroupRole, isSiteAdmin } from '../../lib/viewer'

/** The signed-in User's id. Joining and leaving are only offered to them, so anyone else is an error. */
async function requireUserId(): Promise<string> {
  const { userId } = await auth()
  if (!userId) throw new Error('Sign in to join or leave a Group.')
  return userId
}

/**
 * Makes the signed-in User a Member of a public Group, then refreshes the Groups page and Group
 * pages. Private Groups refuse: Users join those by request or invite.
 */
export async function joinGroup(groupId: string): Promise<void> {
  const userId = await requireUserId()
  const group = await getGroup(groupId)
  // A pending or rejected Group is "not found" to everyone but its Owner and Site Admins, and none of
  // them can join it, so treat it like a missing Group: do nothing, and don't reveal that it exists.
  if (!group || group.status !== 'approved') return
  if (group.visibility === 'private') throw new Error('This Group is private. Request to join instead.')
  await ensureUser(userId)
  // Also checks the Group is public and approved, in case that changed since the lines above.
  await addMembership(userId, groupId)
  revalidatePath('/groups', 'layout')
}

/** Asks to join a private Group for the signed-in User and notifies its Owner, then refreshes the pages. */
export async function requestToJoin(groupId: string): Promise<void> {
  const userId = await requireUserId()
  await ensureUser(userId)
  const added = await addJoinRequest(userId, groupId)
  if (added) await joinRequested(groupId, userId)
  revalidatePath('/groups', 'layout')
}

/** Withdraws the signed-in User's Request to join, then refreshes the pages. */
export async function cancelJoinRequest(groupId: string): Promise<void> {
  const userId = await requireUserId()
  await removeJoinRequest(userId, groupId)
  revalidatePath('/groups', 'layout')
}

/**
 * Makes the signed-in User a Member of a private Group through its invite link, then refreshes the
 * pages. An old or wrong token is an error, so they hear the link no longer works.
 */
export async function acceptGroupInvite(groupId: string, token: string): Promise<void> {
  const userId = await requireUserId()
  await ensureUser(userId)
  const accepted = await acceptInvite(userId, groupId, token)
  revalidatePath('/groups', 'layout')
  if (!accepted) throw new Error('This invite link no longer works.')
}

/** Throws unless the signed-in User owns the Group or is a Site Admin, so may manage its requests. */
async function requireRequestManager(groupId: string): Promise<void> {
  const [{ userId }, siteAdmin, group] = await Promise.all([auth(), isSiteAdmin(), getGroup(groupId)])
  if (!userId) throw new Error('Sign in to manage requests.')
  if (!group) throw new Error('Group not found.')
  // Only ownership matters here, so there's no need to look up a Membership.
  if (!canManageRequests(getGroupRole(group, userId, false), siteAdmin)) {
    throw new Error('Only the Group Owner or a Site Admin can manage requests.')
  }
}

/**
 * Owner or Site Admin: approves a User's Request to join, making them a Member, then refreshes the
 * pages. An error if the request is gone (withdrawn, or already handled).
 */
export async function approveRequest(groupId: string, requesterId: string): Promise<void> {
  await requireRequestManager(groupId)
  const approved = await approveJoinRequest(requesterId, groupId)
  revalidatePath('/groups', 'layout')
  if (!approved) throw new Error('That request is no longer pending.')
}

/**
 * Owner or Site Admin: declines a User's Request to join, then refreshes the pages. They can ask
 * again. An error if the request is gone.
 */
export async function declineRequest(groupId: string, requesterId: string): Promise<void> {
  await requireRequestManager(groupId)
  const declined = await removeJoinRequest(requesterId, groupId)
  revalidatePath('/groups', 'layout')
  if (!declined) throw new Error('That request is no longer pending.')
}

/** Owner or Site Admin: gives a private Group a new invite link, so links sent before stop working. */
export async function resetInviteLink(groupId: string): Promise<void> {
  await requireRequestManager(groupId)
  const reset = await resetInviteToken(groupId)
  revalidatePath('/groups', 'layout')
  if (!reset) throw new Error('Only private Groups have an invite link.')
}

/** Ends the signed-in User's Membership in the Group, then refreshes the Groups page and Group pages. */
export async function leaveGroup(groupId: string): Promise<void> {
  const userId = await requireUserId()
  await removeMembership(userId, groupId)
  revalidatePath('/groups', 'layout')
}

/** Reads and checks the whole Add / Edit Group form: its fields and its image. */
async function parseGroup(formData: FormData) {
  const parsed = parseGroupForm(formData)
  const image = await parseGroupImage(formData)
  if (parsed.ok && image.ok) return { ok: true as const, group: parsed.group, image: image.change }
  return { ok: false as const, errors: { ...(!parsed.ok && parsed.errors), ...(!image.ok && { image: image.error }) } }
}

/**
 * Uploads a Group's new image, if there is one, then runs `save` with its URL (null to remove the
 * image, undefined to leave it alone). If the save fails, the upload is deleted again, so no file is
 * left without a Group.
 */
async function saveWithImage<T>(change: ImageChange, save: (image: string | null | undefined) => Promise<T>): Promise<T> {
  const image = change ? await storeImage(change) : change
  try {
    return await save(image)
  } catch (error) {
    await deleteImage(image)
    throw error
  }
}

/** Adds a Group owned by the signed-in User, then opens its Group page. */
export async function addGroup(formData: FormData): Promise<GroupFormResult> {
  const { userId } = await auth()
  if (!userId) return { errors: { form: 'Sign in to add your Group.' } }

  const parsed = await parseGroup(formData)
  if (!parsed.ok) return { errors: parsed.errors }

  // The Owner needs a row so they appear in their Group's Members list.
  await ensureUser(userId)
  const groupId = await saveWithImage(parsed.image, (image) => createGroup({ ...parsed.group, image }, userId))
  redirect(groupPath(groupId))
}

/**
 * Saves changes to a Group by its Owner or a Site Admin, deletes its old image file if that
 * was replaced or removed, then opens its Group page. Bound to a Group id by the edit page.
 */
export async function editGroup(groupId: string, formData: FormData): Promise<GroupFormResult> {
  const { userId } = await auth()
  if (!userId) return { errors: { form: 'Sign in to edit your Group.' } }

  const parsed = await parseGroup(formData)
  if (!parsed.ok) return { errors: parsed.errors }

  const [siteAdmin, group] = await Promise.all([isSiteAdmin(), getGroup(groupId)])
  const notAllowed = { errors: { form: 'Only the Group Owner or a Site Admin can edit this Group.' } }
  const role = group && getGroupRole(group, userId, false)
  // Checked here so nobody else can upload files; `updateGroup` checks again as it saves.
  if (!group || !role || !canEditGroup(role, siteAdmin)) return notAllowed
  // Only the Owner picks public or private; a Site Admin's edit leaves it as it is.
  const input = canSetVisibility(role) ? parsed.group : { ...parsed.group, visibility: undefined }
  await saveWithImage(parsed.image, async (image) => {
    const saved = await updateGroup(groupId, { userId, siteAdmin }, { ...input, image })
    if (!saved) throw new Error('The Group was deleted or changed Owner during the edit.')
  })
  if (parsed.image !== undefined) await deleteImage(group.image)
  redirect(groupPath(groupId))
}

/**
 * Deletes a Group, with its Memberships and Requests to join, for its Owner or a Site Admin. Then
 * refreshes everywhere Groups are listed and opens the Groups page. An error, with the reason, if the
 * Group is already gone or the User may not delete it.
 */
export async function deleteOwnedGroup(groupId: string): Promise<void> {
  const { userId } = await auth()
  if (!userId) throw new Error('Sign in to delete your Group.')
  const deleted = await deleteGroup(groupId, { userId, siteAdmin: await isSiteAdmin() })
  if (!deleted) {
    // Say why: a Site Admin may have deleted it first, which isn't a permissions problem.
    if (!(await getGroup(groupId))) throw new Error('That Group was already deleted.')
    throw new Error('Only the Group Owner or a Site Admin can delete this Group.')
  }
  revalidatePath('/groups', 'layout')
  revalidatePath('/profile/groups')
  revalidatePath('/admin')
  redirect('/groups')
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
