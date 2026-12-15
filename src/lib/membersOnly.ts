import 'server-only'
import { invitePath } from '../data/groups'
import type { Group, MembersOnlyContent, PrivateGroupRequests } from '../types/group'
import { listAnnouncements } from './announcements'
import { getInviteToken } from './groups'
import { listPendingRequests } from './joinRequests'
import { listGroupMembers } from './memberships'
import { ensureUser } from './users'
import { canManageRequests, canSeeMembersOnly, type GroupRole } from './viewer'

/**
 * A private Group's pending requests and invite link, or undefined for public Groups, for anyone
 * but the Owner and Site Admins, and until the Group is approved (nobody can join it before then).
 */
async function getPrivateGroupRequests(
  group: Pick<Group, 'id' | 'visibility' | 'status'>,
  role: GroupRole,
  siteAdmin: boolean,
): Promise<PrivateGroupRequests | undefined> {
  if (group.visibility !== 'private' || group.status !== 'approved' || !canManageRequests(role, siteAdmin)) {
    return undefined
  }
  const [pending, token] = await Promise.all([listPendingRequests(group.id), getInviteToken(group.id)])
  // Every private Group gets a token when it goes private, so this only misses mid-switch.
  if (!token) return undefined
  return { pending, invitePath: invitePath(group.id, token) }
}

/**
 * The one place members-only content for a Group page is loaded. Returns null unless the viewer is
 * a Member, the Owner, or a Site Admin (`siteAdmin`), so non-members never get it in the page,
 * however they ask for it. Includes the Group's Announcements. On private Groups, the Owner and
 * Site Admins also get pending Requests to join and the invite link.
 */
export async function getMembersOnlyContent(
  group: Pick<Group, 'id' | 'ownerId' | 'visibility' | 'status'>,
  role: GroupRole,
  userId: string | null,
  siteAdmin: boolean,
): Promise<MembersOnlyContent | null> {
  if (!userId || !canSeeMembersOnly(role, siteAdmin)) return null
  // Owners who added their Group before `addGroup` made their row get one here, so they're listed.
  if (role === 'owner') await ensureUser(userId)
  const [members, announcements, requests] = await Promise.all([
    listGroupMembers(group, userId, siteAdmin),
    listAnnouncements(group.id),
    getPrivateGroupRequests(group, role, siteAdmin),
  ])
  return { members, announcements, ...(requests && { requests }) }
}
