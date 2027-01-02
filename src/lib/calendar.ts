/** A calendar day as `YYYY-MM-DD` in local time. Strings in this form sort in date order. */
export type DateKey = string

export function toDateKey(date: Date): DateKey {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** The first day of the month `offset` months after the one `dateKey` falls in. */
export function monthStart(dateKey: DateKey, offset: number): Date {
  const [year, month] = dateKey.split('-').map(Number)
  return new Date(year, month - 1 + offset, 1)
}

/** One square of a month grid: a day of the month, or a blank before the 1st or after the last day. */
export interface CalendarCell {
  key: string
  /** Null for a blank. */
  dateKey: DateKey | null
  day: number | null
}

/** The month starting at `start`, as weeks of 7 cells, Sunday first. */
export function monthWeeks(start: Date): CalendarCell[][] {
  const year = start.getFullYear()
  const month = start.getMonth()
  const leadingBlanks = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cellCount = Math.ceil((leadingBlanks + daysInMonth) / 7) * 7

  const cells: CalendarCell[] = Array.from({ length: cellCount }, (_, i) => {
    const day = i - leadingBlanks + 1
    if (day < 1 || day > daysInMonth) return { key: `blank-${i}`, dateKey: null, day: null }
    const dateKey = toDateKey(new Date(year, month, day))
    return { key: dateKey, dateKey, day }
  })
  return Array.from({ length: cellCount / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7))
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/** "November 2026". Spelled out by hand so the server and the browser always agree. */
export function formatMonth(date: Date): string {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`
}

/** Today where this code runs: the server's day on the server, the viewer's day in the browser. */
export function todayKey(): DateKey {
  return toDateKey(new Date())
}

const MONTH_ABBREVIATIONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAY_ABBREVIATIONS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** The `Date` (local midnight) for a `YYYY-MM-DD` key. */
function dateFromKey(dateKey: DateKey): Date {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Whether `value` is a real calendar day written `YYYY-MM-DD` (so "2026-02-30" isn't). */
export function isDateKey(value: string): value is DateKey {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  return toDateKey(dateFromKey(value)) === value
}

/** The parts of a day for a date badge: "Thu", "17" and "Dec". */
export function dateBadge(dateKey: DateKey): { weekday: string; day: string; month: string } {
  const date = dateFromKey(dateKey)
  return {
    weekday: WEEKDAY_ABBREVIATIONS[date.getDay()],
    day: String(date.getDate()),
    month: MONTH_ABBREVIATIONS[date.getMonth()],
  }
}

/** One day of a run of days: its key, its day of the month, and its weekday's first letter. */
export interface StripDay {
  dateKey: DateKey
  day: number
  weekdayLetter: string
}

/** `count` days in a row, starting on `first`. */
export function daysFrom(first: DateKey, count: number): StripDay[] {
  const start = dateFromKey(first)
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    return { dateKey: toDateKey(date), day: date.getDate(), weekdayLetter: WEEKDAY_ABBREVIATIONS[date.getDay()][0] }
  })
}

/** The day `count` days after `dateKey` (before it, when negative). */
export function addDays(dateKey: DateKey, count: number): DateKey {
  const date = dateFromKey(dateKey)
  return toDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + count))
}

/** How many days `to` is after `from` (negative when before). Counted in UTC, so daylight saving can't shift it. */
export function daysBetween(from: DateKey, to: DateKey): number {
  const utc = (dateKey: DateKey) => {
    const [year, month, day] = dateKey.split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return Math.round((utc(to) - utc(from)) / 86_400_000)
}

/** "Dec 14 to 27", or "Dec 28 to Jan 10" across months (the year too, across years). */
export function formatDayRange(first: DateKey, last: DateKey): string {
  const start = dateFromKey(first)
  const end = dateFromKey(last)
  const startText = `${MONTH_ABBREVIATIONS[start.getMonth()]} ${start.getDate()}`
  if (start.getFullYear() !== end.getFullYear()) {
    return `${startText}, ${start.getFullYear()} to ${MONTH_ABBREVIATIONS[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`
  }
  const endText = start.getMonth() === end.getMonth() ? String(end.getDate()) : `${MONTH_ABBREVIATIONS[end.getMonth()]} ${end.getDate()}`
  return `${startText} to ${endText}`
}

/** "December": the name of the month `dateKey` falls in. */
export function monthName(dateKey: DateKey): string {
  return MONTH_NAMES[dateFromKey(dateKey).getMonth()]
}

/** "Thu, Dec 17". Spelled out by hand so the server and the browser always agree. */
export function formatDay(dateKey: DateKey): string {
  const date = dateFromKey(dateKey)
  return `${WEEKDAY_ABBREVIATIONS[date.getDay()]}, ${MONTH_ABBREVIATIONS[date.getMonth()]} ${date.getDate()}`
}

/** "Thu 17": a day in a list of one month's Events. */
export function formatShortDay(dateKey: DateKey): string {
  const date = dateFromKey(dateKey)
  return `${WEEKDAY_ABBREVIATIONS[date.getDay()]} ${date.getDate()}`
}

/** "December 17": a day's name for screen readers. */
export function formatLongDay(dateKey: DateKey): string {
  const date = dateFromKey(dateKey)
  return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}`
}

/** A time of day written `HH:MM` (24-hour), e.g. "18:30", as an Event's start or end time. */
export type TimeOfDay = string

/** Whether `value` is a time of day written `HH:MM`, 00:00 to 23:59. */
export function isTimeOfDay(value: string): value is TimeOfDay {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

/** "6:30 PM" for "18:30". */
export function formatTime(time: TimeOfDay): string {
  const [hours, minutes] = time.split(':').map(Number)
  const suffix = hours < 12 ? 'AM' : 'PM'
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`
}

/** Whether an Event runs past midnight: its end time is earlier in the day than its start. */
export function endsNextDay(start: TimeOfDay, end: TimeOfDay | null): boolean {
  // `HH:MM` strings sort in time order.
  return end !== null && end < start
}

/**
 * "6:30 PM", or "6:30 to 8:00 PM" with an end time ("11:00 AM to 1:00 PM" across noon, "10:00 PM to
 * 1:00 AM (next day)" past midnight).
 */
export function formatTimeRange(start: TimeOfDay, end: TimeOfDay | null): string {
  if (!end) return formatTime(start)
  if (endsNextDay(start, end)) return `${formatTime(start)} to ${formatTime(end)} (next day)`
  const [startText, startSuffix] = formatTime(start).split(' ')
  const endText = formatTime(end)
  return endText.endsWith(startSuffix) ? `${startText} to ${endText}` : `${formatTime(start)} to ${endText}`
}

/** The month of `dateKey` as a number of months after the month of `today` (negative before it). */
export function monthOffset(today: DateKey, dateKey: DateKey): number {
  const [todayYear, todayMonth] = today.split('-').map(Number)
  const [year, month] = dateKey.split('-').map(Number)
  return (year - todayYear) * 12 + (month - todayMonth)
}

/** The time of day now (`HH:MM`) where this code runs: the viewer's own time in the browser. */
export function nowTimeKey(): TimeOfDay {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

/** How many minutes an Event runs, past midnight when it ends the next day. */
export function eventMinutes(start: TimeOfDay, end: TimeOfDay): number {
  return toMinutes(end) - toMinutes(start) + (endsNextDay(start, end) ? MINUTES_PER_DAY : 0)
}

/** How long an Event without an end time counts as still going, after it starts. */
const DEFAULT_EVENT_MINUTES = 60

const MINUTES_PER_DAY = 24 * 60

function toMinutes(time: TimeOfDay): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

/**
 * Whether an Event has finished by `now` on `today`: past its end time, which is on the next day when
 * it runs past midnight (or an hour after it started, when it has no end time).
 */
export function eventIsOver(
  event: { date: DateKey; startTime: TimeOfDay; endTime: TimeOfDay | null },
  today: DateKey,
  now: TimeOfDay,
): boolean {
  // Both counted in minutes from midnight at the start of the Event's day.
  const length = event.endTime ? eventMinutes(event.startTime, event.endTime) : DEFAULT_EVENT_MINUTES
  const ends = toMinutes(event.startTime) + length
  return ends <= daysBetween(event.date, today) * MINUTES_PER_DAY + toMinutes(now)
}
