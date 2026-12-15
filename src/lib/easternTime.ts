import 'server-only'
import { toDateKey, type DateKey, type TimeOfDay } from './calendar'

/**
 * The server's idea of now, in US Eastern time, where Old Goat Athletics is based. Vercel's servers
 * run in UTC, which is already tomorrow by the US evening, so pages use this rather than the
 * server's own clock for the first render (the browser then switches to the viewer's own time).
 */

const easternParts = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
})

function parts(now: Date): Record<string, number> {
  return Object.fromEntries(easternParts.formatToParts(now).map((part) => [part.type, Number(part.value)]))
}

/** Today and the time of day (`HH:MM`) in US Eastern time. */
export function easternNow(now: Date = new Date()): { today: DateKey; time: TimeOfDay } {
  const { year, month, day, hour, minute } = parts(now)
  return {
    today: toDateKey(new Date(year, month - 1, day)),
    time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  }
}

/** Yesterday in US Eastern time. */
export function easternYesterday(now: Date = new Date()): DateKey {
  const { year, month, day } = parts(now)
  return toDateKey(new Date(year, month - 1, day - 1))
}
