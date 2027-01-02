import { endsNextDay, eventMinutes, isDateKey, isTimeOfDay } from './calendar'

/** Length limits for an Event. The form shows them; the server enforces them. */
export const EVENT_LIMITS = {
  title: 120,
  location: 120,
  description: 2000,
} as const

/**
 * The longest an Event that runs past midnight can be. An AM/PM slip in the end time adds 12 hours, so
 * this catches those instead of saving an Event that lasts most of a day.
 */
const MAX_OVERNIGHT_HOURS = 12

/** What the Owner writes in an Event. Dates are `YYYY-MM-DD`, times `HH:MM`, in the Group's local time. */
export interface EventInput {
  title: string
  date: string
  startTime: string
  endTime: string | null
  location: string
  description: string
}

/** One message per field that needs fixing, plus `form` for anything else. */
export type EventFormErrors = Partial<Record<keyof EventInput | 'form', string>>

/** What the post and edit actions return: no errors when the Event was saved. */
export interface EventFormResult {
  errors: EventFormErrors
}

function text(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : ''
}

/** Reads and checks the Event form. */
export function parseEventForm(formData: FormData): { ok: true; event: EventInput } | { ok: false; errors: EventFormErrors } {
  const title = text(formData, 'title')
  const date = text(formData, 'date')
  const startTime = text(formData, 'startTime')
  const endTime = text(formData, 'endTime')
  const location = text(formData, 'location')
  // Windows line endings become plain ones, so lengths match what the User sees.
  const description = text(formData, 'description').replaceAll('\r\n', '\n')
  const errors: EventFormErrors = {}

  if (!title) errors.title = 'Add a title.'
  else if (title.length > EVENT_LIMITS.title) errors.title = `Keep the title to ${EVENT_LIMITS.title} characters or fewer.`

  if (!date) errors.date = 'Pick a date.'
  else if (!isDateKey(date)) errors.date = 'Pick a real date.'

  if (!startTime) errors.startTime = 'Add a start time.'
  else if (!isTimeOfDay(startTime)) errors.startTime = 'Enter a time like 6:30 PM.'

  if (endTime && !isTimeOfDay(endTime)) errors.endTime = 'Enter a time like 8:00 PM.'
  // An earlier end time is fine: the Event runs past midnight (see `endsNextDay`).
  else if (endTime && endTime === startTime) errors.endTime = 'Pick a different time than the start.'
  else if (
    endTime &&
    isTimeOfDay(startTime) &&
    endsNextDay(startTime, endTime) &&
    eventMinutes(startTime, endTime) > MAX_OVERNIGHT_HOURS * 60
  ) {
    errors.endTime = `Check AM and PM. An Event past midnight can last up to ${MAX_OVERNIGHT_HOURS} hours.`
  }

  if (!location) errors.location = 'Add where it is.'
  else if (location.length > EVENT_LIMITS.location) errors.location = `Keep the location to ${EVENT_LIMITS.location} characters or fewer.`

  if (description.length > EVENT_LIMITS.description) {
    errors.description = `Keep the details to ${EVENT_LIMITS.description} characters or fewer.`
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return { ok: true, event: { title, date, startTime, endTime: endTime || null, location, description } }
}

/** What the form says when an Event's date is already past, on the server or in the dialog. */
export const PAST_DATE_ERROR = 'Pick today or a later day.'
