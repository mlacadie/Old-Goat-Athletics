import { isClerkAPIResponseError, isReverificationCancelledError } from '@clerk/nextjs/errors'

/**
 * The message to show when a change to the User's Clerk account fails: Clerk's own explanation
 * (e.g. "Password has been found in an online data breach") when it gives one. Null when the User
 * cancelled Clerk's confirm-it's-you step, which needs no message.
 */
export function clerkErrorMessage(error: unknown, fallback: string): string | null {
  if (isReverificationCancelledError(error)) return null
  if (isClerkAPIResponseError(error)) {
    const [first] = error.errors
    return first?.longMessage ?? first?.message ?? fallback
  }
  return fallback
}
