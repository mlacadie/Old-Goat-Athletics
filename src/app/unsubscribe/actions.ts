'use server'

import { assertText } from '../../lib/ids'
import { unsubscribe } from '../../lib/users'

/** Turns off email for whoever an unsubscribe link belongs to, signed in or not. An error if it isn't anyone's. */
export async function unsubscribeWithToken(token: string): Promise<void> {
  assertText(token)
  if (!(await unsubscribe(token))) throw new Error('This unsubscribe link doesn’t work.')
}
