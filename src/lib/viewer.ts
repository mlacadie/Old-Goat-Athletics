import { auth } from '@clerk/nextjs/server'
import type { Group } from '../types/group'

/**
 * How the person looking at a Group page relates to that Group. Decides what the page shows:
 * Visitors and Users see public info, Members also see members-only content, and the Owner
 * also gets the controls to edit the Group. Being a Site Admin is separate (see `isSiteAdmin`).
 */
export type GroupRole = 'visitor' | 'user' | 'member' | 'owner'

/** The value of `role` in a Site Admin's Clerk public metadata. */
const SITE_ADMIN_ROLE = 'admin'

/**
 * The signed-in User's id, or null for a Visitor. Read from the session token, so it makes no
 * network request.
 */
export async function getCurrentUserId(): Promise<string | null> {
  const { userId } = await auth()
  return userId
}

/** Whether session token claims belong to a Site Admin. Shared by `isSiteAdmin` and the proxy. */
export function hasSiteAdminRole(claims: CustomJwtSessionClaims | null | undefined): boolean {
  return claims?.metadata?.role === SITE_ADMIN_ROLE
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
