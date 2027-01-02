'use server'

import { auth, clerkClient, currentUser, reverificationError } from '@clerk/nextjs/server'
import { isClerkAPIResponseError } from '@clerk/nextjs/errors'
import { listOwnedGroups } from '../../lib/groups'
import { assertText } from '../../lib/ids'
import { setMuted } from '../../lib/memberships'
import { deleteUser, setEmailNotifications, syncUser, userRecordFromClerk } from '../../lib/users'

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

/**
 * Deletes the signed-in User's account for good, in Clerk and in our database. Needs a recent
 * confirm-it's-you step: without one it returns the error that makes Clerk's `useReverification` ask.
 * Returns `ownsGroups`, with nothing deleted, while they still own a Group, since its Members would
 * be left without an Owner.
 */
export async function deleteMyAccount() {
  const { userId, has } = await auth()
  if (!userId) throw new Error('Sign in to delete your account.')
  if (!has({ reverification: 'strict' })) return reverificationError('strict')
  if ((await listOwnedGroups(userId)).length > 0) return 'ownsGroups' as const

  const clerk = await clerkClient()
  try {
    await clerk.users.deleteUser(userId)
  } catch (error) {
    // Already deleted, e.g. in another tab: still clean up our side.
    if (!isClerkAPIResponseError(error) || error.status !== 404) throw error
  }
  try {
    await deleteUser(userId)
  } catch (error) {
    // The account is gone, so don't report a failure. Clerk's webhook deletes the same data, and retries.
    console.error('Couldn’t delete a User’s data after deleting their account', error)
  }
  return 'deleted' as const
}
