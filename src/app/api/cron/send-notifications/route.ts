import type { NextRequest } from 'next/server'
import { cleanUpNotifications, sendQueuedNotifications } from '../../../../lib/notifications'

/**
 * Sends Notifications that failed earlier, then clears out old ones. Vercel Cron calls it once a day
 * (see vercel.json) with `Authorization: Bearer <CRON_SECRET>`; anyone else, or any call while
 * CRON_SECRET isn't set, gets a 401.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  await sendQueuedNotifications()
  await cleanUpNotifications()
  return Response.json({ ok: true })
}
