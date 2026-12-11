import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import GroupPage from '../../../components/groups/GroupPage'
import { todayKey } from '../../../lib/calendar'
import { getGroup } from '../../../lib/groups'
import { getInviteToken, hasRequested } from '../../../lib/joinRequests'
import { getMembersOnlyContent } from '../../../lib/membersOnly'
import { hasJoined } from '../../../lib/memberships'
import { canEditGroup, getCurrentUserId, getGroupRole, isSiteAdmin, type GroupRole } from '../../../lib/viewer'
import type { Group, PrivateGroupAccess } from '../../../types/group'

type Props = {
  params: Promise<{ groupId: string }>
  /** `invite` is set when the page was opened from a private Group's invite link. */
  searchParams: Promise<{ invite?: string | string[] }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const group = await getGroup((await params).groupId)
  if (!group) return { title: 'Group not found | Old Goat Athletics' }
  return {
    title: `${group.name} | Old Goat Athletics`,
    description: group.description,
  }
}

/**
 * On a private Group, how the viewer can get in: whether they already asked, and whether the page's
 * invite token is the Group's current one. Undefined for public Groups. Members and the Owner are
 * already in, so nothing is looked up for them.
 */
async function getPrivateGroupAccess(
  group: Group,
  role: GroupRole,
  userId: string | null,
  inviteParam: string | string[] | undefined,
): Promise<PrivateGroupAccess | undefined> {
  if (group.visibility !== 'private') return undefined
  if (role === 'member' || role === 'owner') return { requested: false, inviteExpired: false }
  const token = typeof inviteParam === 'string' && inviteParam ? inviteParam : undefined
  const [requested, currentToken] = await Promise.all([
    userId ? hasRequested(userId, group.id) : false,
    token ? getInviteToken(group.id) : null,
  ])
  const inviteWorks = token !== undefined && token === currentToken
  return {
    requested,
    ...(inviteWorks && { invite: token }),
    inviteExpired: token !== undefined && !inviteWorks,
  }
}

export default async function Page({ params, searchParams }: Props) {
  const group = await getGroup((await params).groupId)
  if (!group) notFound()

  const [userId, siteAdmin, { invite }] = await Promise.all([getCurrentUserId(), isSiteAdmin(), searchParams])
  // Owners are Members by owning the Group, so only look up a Membership for other Users.
  const joined = userId !== null && userId !== group.ownerId && (await hasJoined(userId, group.id))
  const role = getGroupRole(group, userId, joined)
  const [membersOnly, access] = await Promise.all([
    // Null for non-members (Site Admins excepted), so members-only content is never sent to them.
    getMembersOnlyContent(group, role, userId, siteAdmin),
    getPrivateGroupAccess(group, role, userId, invite),
  ])

  const today = todayKey()

  return (
    <GroupPage
      group={group}
      role={role}
      canEdit={canEditGroup(role, siteAdmin)}
      membersOnly={membersOnly}
      access={access}
      today={today}
    />
  )
}
