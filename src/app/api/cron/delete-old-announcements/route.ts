import type { NextRequest } from 'next/server'
import { deleteExpiredAnnouncements } from '../../../../lib/announcements'

/**
 * Deletes Announcements older than 6 months, from every Group. Vercel Cron calls it once a day (see
 * vercel.json) with `Authorization: Bearer <CRON_SECRET>`; anyone else, or any call while
 * CRON_SECRET isn't set, gets a 401. The Group page already hides Announcements that old, so this
 * only clears them out of the database.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  const deleted = await deleteExpiredAnnouncements()
  return Response.json({ deleted })
}
