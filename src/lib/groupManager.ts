import 'server-only'
import { auth } from '@clerk/nextjs/server'
import { getGroup } from './groups'
import { getGroupRole, isSiteAdmin, type GroupRole } from './viewer'

/**
 * For server actions that manage a Group's posts: the signed-in User's id when `canManage` allows
 * them on this Group (as its Owner, or as a Site Admin), otherwise why not. `what` names the posts in
 * the messages, e.g. "Announcements".
 */
export async function getGroupManagerId(
  groupId: string,
  canManage: (role: GroupRole, siteAdmin: boolean) => boolean,
  what: string,
): Promise<{ userId: string } | { error: string }> {
  const [{ userId }, siteAdmin, group] = await Promise.all([auth(), isSiteAdmin(), getGroup(groupId)])
  if (!userId) return { error: `Sign in to manage ${what}.` }
  if (!group) return { error: 'Group not found.' }
  // Only ownership matters here, so there's no need to look up a Membership.
  if (!canManage(getGroupRole(group, userId, false), siteAdmin)) {
    return { error: `Only the Group Owner or a Site Admin can manage ${what}.` }
  }
  return { userId }
}
