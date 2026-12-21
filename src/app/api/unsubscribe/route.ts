import { NextResponse, type NextRequest } from 'next/server'
import { unsubscribe } from '../../../lib/users'

/**
 * Email apps without one-click unsubscribe open the List-Unsubscribe address in a browser instead.
 * Some also open links by themselves, so this only leads to the page that asks.
 */
export function GET(request: NextRequest) {
  const page = new URL('/unsubscribe', request.url)
  page.searchParams.set('token', request.nextUrl.searchParams.get('token') ?? '')
  return NextResponse.redirect(page)
}

/**
 * Email apps call this when someone presses the app's own Unsubscribe button (the List-Unsubscribe
 * header, RFC 8058). The link inside the email opens /unsubscribe instead.
 */
export async function POST(request: NextRequest) {
  const done = await unsubscribe(request.nextUrl.searchParams.get('token') ?? '')
  return done ? new Response('Unsubscribed') : new Response('Unknown unsubscribe link', { status: 404 })
}
