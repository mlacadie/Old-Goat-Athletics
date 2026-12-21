import type { NextRequest } from 'next/server'
import { unsubscribe } from '../../../lib/users'

/**
 * Email apps call this when someone presses the app's own Unsubscribe button (the List-Unsubscribe
 * header, RFC 8058). The link inside the email opens /unsubscribe instead.
 */
export async function POST(request: NextRequest) {
  const done = await unsubscribe(request.nextUrl.searchParams.get('token') ?? '')
  return done ? new Response('Unsubscribed') : new Response('Unknown unsubscribe link', { status: 404 })
}
