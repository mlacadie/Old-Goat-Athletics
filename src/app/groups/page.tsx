import type { Metadata } from 'next'
import GroupsPage from '../../components/groups/GroupsPage'
import { listGroupsFor } from '../../lib/groups'
import { getCurrentUserId, isSiteAdmin } from '../../lib/viewer'

export const metadata: Metadata = {
  title: 'Groups | Old Goat Athletics',
  description: 'Clubs, teams, and crews for Old Goats such as yourself. Find one near you, or add your own.',
}

// Groups live in the database and Users add them at any time, so render the list per request.
export const dynamic = 'force-dynamic'

export default async function Page() {
  const [userId, siteAdmin] = await Promise.all([getCurrentUserId(), isSiteAdmin()])
  return <GroupsPage groups={await listGroupsFor(userId, siteAdmin)} signedIn={userId !== null} />
}
