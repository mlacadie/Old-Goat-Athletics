import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import GroupPage from '../../../components/groups/GroupPage'
import { easternNow } from '../../../lib/easternTime'
import { listGroupPhotos } from '../../../lib/groupPhotos'
import { getGroup, getInviteToken } from '../../../lib/groups'
import { hasRequested } from '../../../lib/joinRequests'
import { getMembersOnlyContent } from '../../../lib/membersOnly'
import { hasJoined } from '../../../lib/memberships'
import {
  canArrangePhotos,
  canEditGroup,
  canManageAnnouncements,
  canManageEvents,
  canRemovePhotos,
  canSeeGroup,
  getCurrentUserId,
  getGroupRole,
  isSiteAdmin,
  type GroupRole,
} from '../../../lib/viewer'
import type { Group, PrivateGroupAccess } from '../../../types/group'

type Props = {
  params: Promise<{ groupId: string }>
  /** `invite` is set when the page was opened from a private Group's invite link. */
  searchParams: Promise<{ invite?: string | string[] }>
}

/**
 * The Group, or undefined when there is none or the viewer may not see it: a Group waiting for
 * Group Approval (or rejected) is only for its Owner and Site Admins, so it's "not found" to anyone
 * else, its name included.
 */
async function getVisibleGroup(groupId: string, userId: string | null, siteAdmin: boolean): Promise<Group | undefined> {
  const group = await getGroup(groupId)
  return group && canSeeGroup(group, userId, siteAdmin) ? group : undefined
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ groupId }, userId, siteAdmin] = await Promise.all([params, getCurrentUserId(), isSiteAdmin()])
  const group = await getVisibleGroup(groupId, userId, siteAdmin)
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
  const [{ groupId }, userId, siteAdmin, { invite }] = await Promise.all([
    params,
    getCurrentUserId(),
    isSiteAdmin(),
    searchParams,
  ])
  const group = await getVisibleGroup(groupId, userId, siteAdmin)
  if (!group) notFound()

  // Owners are Members by owning the Group, so only look up a Membership for other Users.
  const joined = userId !== null && userId !== group.ownerId && (await hasJoined(userId, group.id))
  const role = getGroupRole(group, userId, joined)
  const [photos, membersOnly, access] = await Promise.all([
    listGroupPhotos(group.id),
    // Null for non-members (Site Admins excepted), so members-only content is never sent to them.
    getMembersOnlyContent(group, role, userId, siteAdmin),
    getPrivateGroupAccess(group, role, userId, invite),
  ])

  // US Eastern, not the server's own clock (UTC), which is already tomorrow by the US evening.
  const { today, time } = easternNow()

  return (
    <GroupPage
      group={group}
      photos={photos}
      role={role}
      canEdit={canEditGroup(role, siteAdmin)}
      canManageAnnouncements={canManageAnnouncements(role, siteAdmin)}
      canManageEvents={canManageEvents(role, siteAdmin)}
      canArrangePhotos={canArrangePhotos(role)}
      canRemovePhotos={canRemovePhotos(role, siteAdmin)}
      siteAdmin={siteAdmin}
      membersOnly={membersOnly}
      access={access}
      today={today}
      nowTime={time}
    />
  )
}
