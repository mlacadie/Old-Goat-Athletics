import type { Metadata } from 'next'
import { auth } from '@clerk/nextjs/server'
import NotificationSettings from '../../../components/account/NotificationSettings'
import { listJoinedGroups } from '../../../lib/memberships'
import { getEmailNotifications } from '../../../lib/users'

export const metadata: Metadata = { title: 'Notifications | Old Goat Athletics' }

export default async function Page() {
  // The profile layout already sent Visitors to sign in.
  const { userId } = await auth.protect()
  const [emailNotifications, groups] = await Promise.all([getEmailNotifications(userId), listJoinedGroups(userId)])
  return <NotificationSettings initialEmailNotifications={emailNotifications} groups={groups} />
}
