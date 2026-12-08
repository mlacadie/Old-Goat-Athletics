import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import GroupPage from '../../../components/groups/GroupPage'
import { todayKey } from '../../../lib/calendar'
import { getGroup } from '../../../lib/groups'
import { getMembersOnlyContent } from '../../../lib/membersOnly'
import { hasJoined } from '../../../lib/memberships'
import { canEditGroup, getCurrentUserId, getGroupRole, isSiteAdmin } from '../../../lib/viewer'

type Props = { params: Promise<{ groupId: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const group = await getGroup((await params).groupId)
  if (!group) return { title: 'Group not found | Old Goat Athletics' }
  return {
    title: `${group.name} | Old Goat Athletics`,
    description: group.description,
  }
}

export default async function Page({ params }: Props) {
  const group = await getGroup((await params).groupId)
  if (!group) notFound()

  const [userId, siteAdmin] = await Promise.all([getCurrentUserId(), isSiteAdmin()])
  // Owners are Members by owning the Group, so only look up a Membership for other Users.
  const joined = userId !== null && userId !== group.ownerId && (await hasJoined(userId, group.id))
  const role = getGroupRole(group, userId, joined)
  // Null for non-members (Site Admins excepted), so members-only content is never sent to them.
  const membersOnly = await getMembersOnlyContent(group, role, userId, siteAdmin)

  const today = todayKey()

  return (
    <GroupPage
      group={group}
      role={role}
      canEdit={canEditGroup(role, siteAdmin)}
      membersOnly={membersOnly}
      today={today}
    />
  )
}
