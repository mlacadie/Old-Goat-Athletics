import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import DeleteGroupSection from '../../../../components/groups/DeleteGroupSection'
import GroupForm from '../../../../components/groups/GroupForm'
import { groupPath } from '../../../../data/groups'
import { getGroup, listKnownCities } from '../../../../lib/groups'
import { canEditGroup, canSetVisibility, getCurrentUserId, getGroupRole, isSiteAdmin } from '../../../../lib/viewer'
import { editGroup } from '../../actions'

type Props = { params: Promise<{ groupId: string }> }

export const metadata: Metadata = { title: 'Edit Group | Old Goat Athletics' }

/** Signed-in Users only (see proxy.ts). Anyone but the Group Owner or a Site Admin gets "Group not found". */
export default async function Page({ params }: Props) {
  const [group, userId, siteAdmin] = await Promise.all([
    getGroup((await params).groupId),
    getCurrentUserId(),
    isSiteAdmin(),
  ])
  if (!group) notFound()
  // Only ownership matters here, so there's no need to look up a Membership.
  const role = getGroupRole(group, userId, false)
  if (!canEditGroup(role, siteAdmin)) notFound()
  const isOwner = role === 'owner'

  return (
    <GroupForm
      heading={isOwner ? 'Edit your Group' : `Edit ${group.name}`}
      intro={
        isOwner
          ? 'Changes show on the Groups page and your Group page as soon as you save.'
          : 'You’re editing as a Site Admin. The Owner stays the same, and changes show as soon as you save.'
      }
      submitLabel="Save changes"
      cancelHref={groupPath(group.id)}
      group={group}
      knownCities={await listKnownCities()}
      canSetVisibility={canSetVisibility(role)}
      action={editGroup.bind(null, group.id)}
    >
      <DeleteGroupSection groupId={group.id} groupName={group.name} />
    </GroupForm>
  )
}
