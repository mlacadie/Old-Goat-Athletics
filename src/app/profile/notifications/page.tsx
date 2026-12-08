import type { Metadata } from 'next'
import { auth } from '@clerk/nextjs/server'
import NotificationSettings from '../../../components/account/NotificationSettings'
import { getEmailNotifications } from '../../../lib/users'

export const metadata: Metadata = { title: 'Notifications | Old Goat Athletics' }

export default async function Page() {
  // The profile layout already sent Visitors to sign in.
  const { userId } = await auth.protect()
  return <NotificationSettings initialEmailNotifications={await getEmailNotifications(userId)} />
}
