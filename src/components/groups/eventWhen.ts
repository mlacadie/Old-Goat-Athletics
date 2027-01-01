import dayjs, { type Dayjs } from 'dayjs'
import { endsNextDay, type DateKey, type TimeOfDay } from '../../lib/calendar'
import type { GroupEvent } from '../../types/group'

/** When an Event happens, as the Event form's pickers (`EventWhenFields`) hold it. Null when a field is empty. */
export interface EventWhen {
  date: Dayjs | null
  start: Dayjs | null
  end: Dayjs | null
}

/** A time of day as a Dayjs, which the time pickers need. The day itself doesn't matter. */
function timeValue(time: TimeOfDay): Dayjs {
  return dayjs(`2000-01-01T${time}`)
}

/** The pickers' starting values: the Event's, or empty for a new one. */
export function initialWhen(event?: GroupEvent): EventWhen {
  return {
    date: event ? dayjs(event.date) : null,
    start: event ? timeValue(event.startTime) : null,
    end: event?.endTime ? timeValue(event.endTime) : null,
  }
}

/**
 * A picker's value as the form sends it: `format` (`YYYY-MM-DD` or `HH:mm`), empty when the field
 * is, or "invalid" while what's typed isn't a whole date or time, which the server turns into a message.
 */
function formValue(value: Dayjs | null, format: string): string {
  if (value === null) return ''
  return value.isValid() ? value.format(format) : 'invalid'
}

/** Adds the date and times to the Event form's data, in the shapes `parseEventForm()` checks. */
export function setWhenFormData(formData: FormData, when: EventWhen): void {
  formData.set('date', formValue(when.date, 'YYYY-MM-DD'))
  formData.set('startTime', formValue(when.start, 'HH:mm'))
  formData.set('endTime', formValue(when.end, 'HH:mm'))
}

/** The picked times are whole times that run past midnight, so the form can say so. */
export function runsPastMidnight({ start, end }: EventWhen): boolean {
  if (!start?.isValid() || !end?.isValid()) return false
  return endsNextDay(start.format('HH:mm'), end.format('HH:mm'))
}

/** The picked date is a whole date before `today`, which the server would refuse (see `PAST_DATE_ERROR`). */
export function isBeforeToday(when: EventWhen, today: DateKey): boolean {
  return when.date !== null && when.date.isValid() && when.date.format('YYYY-MM-DD') < today
}
