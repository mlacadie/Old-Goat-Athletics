import type { Metadata } from 'next'
import { auth } from '@clerk/nextjs/server'
import MyGroups from '../../../components/account/MyGroups'
import { listMyGroups } from '../../../lib/memberships'

export const metadata: Metadata = { title: 'My Groups | Old Goat Athletics' }

export default async function Page() {
  // The profile layout already sent Visitors to sign in.
  const { userId } = await auth.protect()
  return <MyGroups groups={await listMyGroups(userId)} />
}
