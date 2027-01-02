'use client'

import { Stack } from '@mui/material'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { TimePicker } from '@mui/x-date-pickers/TimePicker'
import dayjs from 'dayjs'
import type { DateKey } from '../../lib/calendar'
import type { EventFormErrors } from '../../lib/eventForm'
import { runsPastMidnight, type EventWhen } from './eventWhen'

/**
 * The Event form's Date, Starts, and Ends (optional) fields: MUI X pickers, styled by the site's
 * theme. Type into them, or open the calendar or clock. Phones get full-screen pickers. An
 * Event can't be dated before `minDate`. An end time earlier than the start is the next day, and Ends says so.
 */
export default function EventWhenFields({
  when,
  onChange,
  errors,
  minDate,
}: {
  when: EventWhen
  onChange: (when: EventWhen) => void
  errors: EventFormErrors
  /**
   * Earliest day the date picker offers: today, or the Event's own date while one from last
   * night is still going. The picker only marks earlier days red; `EventDialog` refuses them on submit.
   */
  minDate: DateKey
}) {
  const fieldSlot = (field: 'date' | 'startTime' | 'endTime', required: boolean, hint?: string) => ({
    textField: { fullWidth: true, required, error: Boolean(errors[field]), helperText: errors[field] ?? hint },
    // 44px, to tap on phones.
    openPickerButton: { sx: { width: 44, height: 44 } },
  })

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <DatePicker
          label="Date"
          value={when.date}
          onChange={(date) => onChange({ ...when, date })}
          minDate={dayjs(minDate)}
          slotProps={fieldSlot('date', true)}
        />
        <TimePicker
          label="Starts"
          value={when.start}
          onChange={(start) => onChange({ ...when, start })}
          slotProps={fieldSlot('startTime', true)}
        />
        <TimePicker
          label="Ends (optional)"
          value={when.end}
          onChange={(end) => onChange({ ...when, end })}
          slotProps={{
            ...fieldSlot('endTime', false, runsPastMidnight(when) ? 'The next day' : undefined),
            actionBar: { actions: ['clear', 'accept'] },
          }}
        />
      </Stack>
    </LocalizationProvider>
  )
}
