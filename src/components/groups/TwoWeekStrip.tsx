'use client'

import { useState } from 'react'
import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import CloseIcon from '@mui/icons-material/Close'
import { colors } from '../../theme'
import {
  addDays,
  daysBetween,
  daysFrom,
  formatDayRange,
  formatLongDay,
  monthName,
  monthOffset,
  type DateKey,
  type StripDay,
} from '../../lib/calendar'
import type { GroupEvent } from '../../types/group'
import GroupCalendar from './GroupCalendar'
import EventsTooltip from './EventsTooltip'
import { dayLook, stepButtonSx } from './styles'
import { eventToPick, useGroupEvents } from './useGroupEvents'

/** How many days the strip shows, starting today, and how far its arrows step. */
const STRIP_DAYS = 14

const headerButtonSx = { minHeight: 44, borderRadius: '8px' } as const

/**
 * The strip's arrows. From md up they sit on either end, narrow and as tall as its days; below that
 * they sit under the days, so the days get the full width (and stay 44px wide on phones).
 */
const stripArrowSx = {
  ...stepButtonSx,
  width: { xs: 44, md: 32 },
  height: { xs: 44, md: 'auto' },
  minHeight: { md: 56 },
  borderRadius: '8px',
} as const

const cellSx = {
  height: 56,
  borderRadius: '8px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '2px',
  font: 'inherit',
} as const

/** The weekday letter and the day of the month, stacked. */
function DayLabel({ day }: { day: StripDay }) {
  return (
    <>
      <Box component="span" sx={{ fontSize: '0.7rem', lineHeight: 1 }}>
        {day.weekdayLetter}
      </Box>
      <Box component="span" sx={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.5rem', lineHeight: 1 }}>
        {day.day}
      </Box>
    </>
  )
}

/**
 * A day with Events, with their details in a tooltip. Upcoming days (and last night, while its
 * Event is still going) are buttons that show their `toPick` in Next up; past days only take focus, for the tooltip. See
 * `dayLook` for its colors.
 */
function EventDay({
  day,
  dayEvents,
  isToday,
  toPick,
  shown,
  pressed,
  onPick,
}: {
  day: StripDay
  dayEvents: GroupEvent[]
  isToday: boolean
  /** The Event that picking this day shows (see `eventToPick`). None: it's past. */
  toPick: GroupEvent | undefined
  /** This day's Event is in Next up. */
  shown: boolean
  pressed: boolean
  onPick: (event: GroupEvent) => void
}) {
  const titles = dayEvents.map((event) => (event.cancelled ? `${event.title} (cancelled)` : event.title)).join(', ')
  const sx = {
    ...cellSx,
    width: '100%',
    ...dayLook({ isToday, isPast: !toPick, hasEvents: true, allCancelled: dayEvents.every((event) => event.cancelled), shown }),
    transition: 'background-color 150ms cubic-bezier(0.22, 1, 0.36, 1)',
    '&:focus-visible': { outline: `2px solid ${colors.navy}`, outlineOffset: 2 },
  }
  if (!toPick) {
    // Not a button, since it can't go in Next up: it takes focus only so keyboards reach the tooltip,
    // whose details describe it.
    return (
      <EventsTooltip events={dayEvents}>
        <Box tabIndex={0} sx={sx}>
          <DayLabel day={day} />
        </Box>
      </EventsTooltip>
    )
  }
  return (
    <EventsTooltip events={dayEvents} pickable>
      <ButtonBase
        onClick={() => onPick(toPick)}
        aria-label={`${formatLongDay(day.dateKey)}: ${titles}`}
        aria-pressed={pressed}
        aria-current={isToday ? 'date' : undefined}
        sx={sx}
      >
        <DayLabel day={day} />
      </ButtonBase>
    </EventsTooltip>
  )
}

/**
 * The next two weeks above Next up, today first. The arrows on either end step two weeks back (into
 * Past Events) or forward, and Today comes back; away from today the heading names the days shown.
 * Days with Events show their details in a tooltip and are buttons that show their Event in Next up
 * (except past ones); the others are plain. Colors come from `dayLook`, shared with the month
 * Calendar. Open <Month> shows the month Calendar in a dialog, on the month the strip starts in; it
 * closes once something is picked there, and the strip moves to show that day. The Owner and Site Admins also get Add an Event.
 */
export default function TwoWeekStrip() {
  const { today, events, loaded, shown, pickedId, canPick, pick, canManage, openEditor } = useGroupEvents()
  const [calendarOpen, setCalendarOpen] = useState(false)
  // On phones the Calendar fills the screen, so its days stay 44px wide.
  const theme = useTheme()
  const calendarFullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  // How many two-week steps from today the strip has moved (negative: back).
  const [step, setStep] = useState(0)
  const first = addDays(today, step * STRIP_DAYS)
  const days = daysFrom(first, STRIP_DAYS)
  const last = days[STRIP_DAYS - 1].dateKey
  // Don't step past the Events the page loaded (see `listGroupEvents`), where days would look empty.
  const canGoBack = loaded.from === null || first > loaded.from
  const canGoForward = loaded.until === null || last < loaded.until

  const byDay = new Map<DateKey, GroupEvent[]>()
  for (const event of events) byDay.set(event.date, [...(byDay.get(event.date) ?? []), event])

  const closeCalendar = (pickedDate?: DateKey) => {
    setCalendarOpen(false)
    if (pickedDate) setStep(Math.floor(daysBetween(today, pickedDate) / STRIP_DAYS))
  }

  return (
    <Box component="section" aria-labelledby="two-weeks-heading">
      <Stack direction="row" useFlexGap spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', minHeight: 44 }}>
        <Typography
          id="two-weeks-heading"
          component="h2"
          aria-live="polite"
          sx={{ m: 0, mr: 'auto', fontSize: '1.125rem', fontWeight: 500 }}
        >
          {step === 0 ? 'Next two weeks' : formatDayRange(first, last)}
        </Typography>
        {canManage && (
          <Button startIcon={<AddIcon />} onClick={() => openEditor()} sx={headerButtonSx}>
            Add an Event
          </Button>
        )}
        <Button onClick={() => setCalendarOpen(true)} sx={headerButtonSx}>
          Open {monthName(first)}
        </Button>
        {step !== 0 && (
          <Button onClick={() => setStep(0)} sx={headerButtonSx}>
            Today
          </Button>
        )}
      </Stack>

      <Box
        sx={{
          mt: 1,
          // On phones, reach 4px into the page's side gutters so the days stay 44px wide at 360px.
          mx: { xs: '-4px', md: 0 },
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'auto minmax(0, 1fr) auto' },
          gridTemplateAreas: { xs: '"days days" "earlier later"', md: '"earlier days later"' },
          gap: 0.5,
        }}
      >
        <IconButton
          aria-label="Earlier two weeks"
          disabled={!canGoBack}
          onClick={() => setStep((value) => value - 1)}
          sx={{ ...stripArrowSx, gridArea: 'earlier', justifySelf: 'start' }}
        >
          <ChevronLeftIcon fontSize="small" />
        </IconButton>
        <Box
          sx={{
            gridArea: 'days',
            minWidth: 0,
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(7, minmax(0, 1fr))', md: `repeat(${STRIP_DAYS}, minmax(0, 1fr))` },
            gap: { xs: '2px', md: 0.5 },
          }}
        >
          {days.map((day) => {
            const dayEvents = byDay.get(day.dateKey)
            const isToday = day.dateKey === today
            const isPast = day.dateKey < today
            if (dayEvents) {
              return (
                <EventDay
                  key={day.dateKey}
                  day={day}
                  dayEvents={dayEvents}
                  isToday={isToday}
                  toPick={eventToPick(dayEvents, canPick)}
                  shown={shown?.date === day.dateKey}
                  pressed={pickedId !== undefined && shown?.date === day.dateKey}
                  onPick={(event) => pick(event.id)}
                />
              )
            }
            return (
              <Box
                key={day.dateKey}
                aria-hidden="true"
                sx={{
                  ...cellSx,
                  ...dayLook({ isToday, isPast, hasEvents: false }),
                }}
              >
                <DayLabel day={day} />
              </Box>
            )
          })}
        </Box>
        <IconButton
          aria-label="Later two weeks"
          disabled={!canGoForward}
          onClick={() => setStep((value) => value + 1)}
          sx={{ ...stripArrowSx, gridArea: 'later', justifySelf: 'end' }}
        >
          <ChevronRightIcon fontSize="small" />
        </IconButton>
      </Box>

      <Dialog
        open={calendarOpen}
        onClose={() => closeCalendar()}
        fullWidth
        maxWidth="xs"
        fullScreen={calendarFullScreen}
        aria-labelledby="calendar-dialog-title"
      >
        <DialogTitle id="calendar-dialog-title" sx={{ pr: 7 }}>
          Calendar
        </DialogTitle>
        <IconButton
          aria-label="Close"
          onClick={() => closeCalendar()}
          sx={{ position: 'absolute', right: 8, top: 8, width: 44, height: 44 }}
        >
          <CloseIcon />
        </IconButton>
        <DialogContent sx={{ pt: 0, px: { xs: 2, sm: 3 } }}>
          <GroupCalendar initialOffset={monthOffset(today, first)} onDone={closeCalendar} />
        </DialogContent>
      </Dialog>
    </Box>
  )
}
