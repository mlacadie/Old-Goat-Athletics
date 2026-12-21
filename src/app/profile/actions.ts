'use server'

import { auth, currentUser } from '@clerk/nextjs/server'
import { assertText } from '../../lib/ids'
import { setMuted } from '../../lib/memberships'
import { setEmailNotifications, syncUser, userRecordFromClerk } from '../../lib/users'

export async function updateEmailNotifications(enabled: boolean): Promise<void> {
  const { userId } = await auth()
  if (!userId) throw new Error('Sign in to change Notification preferences.')
  await setEmailNotifications(userId, enabled)
}

/** Turns Notifications from one Group the signed-in User joined off (`muted`) or back on. */
export async function updateGroupMuted(groupId: string, muted: boolean): Promise<void> {
  assertText(groupId)
  if (typeof muted !== 'boolean') throw new Error('Bad request.')
  const { userId } = await auth()
  if (!userId) throw new Error('Sign in to change Notification preferences.')
  if (!(await setMuted(userId, groupId, muted))) throw new Error('You’re no longer a Member of that Group.')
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
