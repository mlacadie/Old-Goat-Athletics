import type { NextRequest } from 'next/server'
import { cleanUpNotifications, sendQueuedNotifications } from '../../../../lib/notifications'

/**
 * Clears out old Notifications, then sends ones that failed earlier. Vercel Cron calls it twice a
 * day (see vercel.json), so each gets another try before it's a day old and given up on. It sends
 * `Authorization: Bearer <CRON_SECRET>`; anyone else, or any call while CRON_SECRET isn't set, gets
 * a 401.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  // First, so trouble sending never stops it.
  await cleanUpNotifications()
  await sendQueuedNotifications()
  return Response.json({ ok: true })
}
