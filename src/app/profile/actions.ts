'use server'

import { auth, currentUser } from '@clerk/nextjs/server'
import { setEmailNotifications, syncUser, userRecordFromClerk } from '../../lib/users'

export async function updateEmailNotifications(enabled: boolean): Promise<void> {
  const { userId } = await auth()
  if (!userId) throw new Error('Sign in to change Notification preferences.')
  await setEmailNotifications(userId, enabled)
}

/**
 * Copies the signed-in User's name, email, and photo from Clerk to the users table right after they
 * change them on the Profile, so the Members list shows them without waiting for the webhook.
 */
export async function syncMyAccount(): Promise<void> {
  const clerkUser = await currentUser()
  if (!clerkUser) throw new Error('Sign in to change your Profile.')
  await syncUser(userRecordFromClerk(clerkUser))
}
