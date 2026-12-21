import { auth } from '@clerk/nextjs/server'
import type { Group } from '../types/group'
import { hasSiteAdminRole } from './siteAdmin'

/**
 * How the person looking at a Group page relates to that Group. Decides what the page shows:
 * Visitors and Users see public info, Members also see members-only content, and the Owner
 * also gets the controls to edit the Group. Being a Site Admin is separate (see `isSiteAdmin`).
 */
export type GroupRole = 'visitor' | 'user' | 'member' | 'owner'

/**
 * The signed-in User's id, or null for a Visitor. Read from the session token, so it makes no
 * network request.
 */
export async function getCurrentUserId(): Promise<string | null> {
  const { userId } = await auth()
  return userId
}

/**
 * Whether the signed-in User is a Site Admin: `{ "role": "admin" }` in their Clerk public metadata,
 * read from the session token, so it makes no network request. False for Visitors.
 */
export async function isSiteAdmin(): Promise<boolean> {
  const { sessionClaims } = await auth()
  return hasSiteAdminRole(sessionClaims)
}

/**
 * The viewer's role in a Group. `hasJoined` says whether the User has a Membership in it; the
 * Owner is a Member by owning the Group, so it doesn't matter for them.
 */
export function getGroupRole(group: Pick<Group, 'ownerId'>, userId: string | null, hasJoined: boolean): GroupRole {
  if (!userId) return 'visitor'
  if (userId === group.ownerId) return 'owner'
  return hasJoined ? 'member' : 'user'
}

/**
 * Whether the viewer may see a Group at all. Approved Groups are for everyone; a pending or rejected
 * Group (see Group Approval) only for its Owner and Site Admins. Everyone else gets "Group not found".
 */
export function canSeeGroup(group: Pick<Group, 'ownerId' | 'status'>, userId: string | null, siteAdmin: boolean): boolean {
  return group.status === 'approved' || siteAdmin || (userId !== null && userId === group.ownerId)
}

/**
 * Members and the Owner see members-only content (Announcements, Events, the Members list). Site
 * Admins see it on every Group without joining.
 */
export function canSeeMembersOnly(role: GroupRole, siteAdmin: boolean): boolean {
  return siteAdmin || role === 'member' || role === 'owner'
}

/** The Owner edits their Group; Site Admins edit any Group. */
export function canEditGroup(role: GroupRole, siteAdmin: boolean): boolean {
  return siteAdmin || role === 'owner'
}

/**
 * Only the Owner chooses whether their Group is public or private. A Site Admin editing someone
 * else's Group leaves it as it is.
 */
export function canSetVisibility(role: GroupRole): boolean {
  return role === 'owner'
}

/** The Owner and Site Admins see a private Group's Requests to join and its invite link, and act on them. */
export function canManageRequests(role: GroupRole, siteAdmin: boolean): boolean {
  return canEditGroup(role, siteAdmin)
}

/**
 * The Owner posts, edits, and deletes their Group's Announcements; Site Admins can on any Group.
 * Members only read them.
 */
export function canManageAnnouncements(role: GroupRole, siteAdmin: boolean): boolean {
  return canEditGroup(role, siteAdmin)
}

/** The Owner posts, edits, cancels, and deletes their Group's Events; Site Admins can on any Group. */
export function canManageEvents(role: GroupRole, siteAdmin: boolean): boolean {
  return canEditGroup(role, siteAdmin)
}

/** Only the Owner adds photos to their Group gallery and puts them in order. */
export function canArrangePhotos(role: GroupRole): boolean {
  return role === 'owner'
}

/** The Owner removes photos from their Group gallery; Site Admins can on any Group. */
export function canRemovePhotos(role: GroupRole, siteAdmin: boolean): boolean {
  return canEditGroup(role, siteAdmin)
}
