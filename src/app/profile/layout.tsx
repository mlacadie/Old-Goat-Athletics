import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { currentUser } from '@clerk/nextjs/server'
import ProfileShell from '../../components/account/ProfileShell'
import { syncUser, userRecordFromClerk } from '../../lib/users'

export default async function Layout({ children }: { children: ReactNode }) {
  const clerkUser = await currentUser()
  if (!clerkUser) redirect('/sign-in')

  // The Clerk webhook normally keeps the users table in sync. Syncing here as well covers local
  // development, where Clerk can't reach the webhook. It only writes when something changed.
  await syncUser(userRecordFromClerk(clerkUser))

  return <ProfileShell>{children}</ProfileShell>
}
