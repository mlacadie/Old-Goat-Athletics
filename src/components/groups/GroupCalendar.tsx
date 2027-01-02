'use client'

import { useId, useState } from 'react'
import { Box, Button, ButtonBase, Chip, Divider, IconButton, Stack, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { colors } from '../../theme'
import {
  formatLongDay,
  formatMonth,
  formatShortDay,
  formatTime,
  monthOffset,
  monthStart,
  monthWeeks,
  toDateKey,
  type CalendarCell,
  type DateKey,
} from '../../lib/calendar'
import type { GroupEvent } from '../../types/group'
import EventsTooltip from './EventsTooltip'
import { dayLook, panelButtonSx, pastDayColor, stepButtonSx } from './styles'
import { eventToPick, useGroupEvents } from './useGroupEvents'

const WEEKDAYS = [
  { letter: 'S', name: 'Sunday' },
  { letter: 'M', name: 'Monday' },
  { letter: 'T', name: 'Tuesday' },
  { letter: 'W', name: 'Wednesday' },
  { letter: 'T', name: 'Thursday' },
  { letter: 'F', name: 'Friday' },
  { letter: 'S', name: 'Saturday' },
]

/**
 * A day with Events, with their details in a tooltip. Upcoming days (and last night, while its
 * Event is still going) are buttons that show their `toPick` in Next up; past days only take focus, for
 * the tooltip. Same colors as the next two weeks (see `dayLook`).
 */
function EventDayButton({
  dateKey,
  day,
  dayEvents,
  isToday,
  toPick,
  selected,
  pressed,
  onPick,
}: {
  dateKey: DateKey
  day: number | null
  dayEvents: GroupEvent[]
  isToday: boolean
  /** The Event that picking this day shows (see `eventToPick`). None: it's past. */
  toPick: GroupEvent | undefined
  /** This day's Event is in Next up. */
  selected: boolean
  /** The viewer picked this day's Event (not just shown by default), for screen readers. */
  pressed: boolean
  onPick: (event: GroupEvent) => void
}) {
  const titles = dayEvents.map((event) => (event.cancelled ? `${event.title} (cancelled)` : event.title)).join(', ')
  const sx = {
    width: '100%',
    height: '100%',
    borderRadius: '8px',
    font: 'inherit',
    fontWeight: 500,
    ...dayLook({
      isToday,
      isPast: !toPick,
      hasEvents: true,
      allCancelled: dayEvents.every((event) => event.cancelled),
      shown: selected,
    }),
    transition: 'background-color 150ms cubic-bezier(0.22, 1, 0.36, 1)',
    '&:focus-visible': { outline: `2px solid ${colors.navy}`, outlineOffset: 2 },
  }
  if (!toPick) {
    // Not a button, since it can't go in Next up: it takes focus only so keyboards reach the tooltip,
    // whose details describe it.
    return (
      <EventsTooltip events={dayEvents}>
        <Box tabIndex={0} sx={{ ...sx, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {day}
        </Box>
      </EventsTooltip>
    )
  }
  return (
    <EventsTooltip events={dayEvents} pickable>
      <ButtonBase
        onClick={() => onPick(toPick)}
        aria-label={`${formatLongDay(dateKey)}: ${titles}`}
        aria-pressed={pressed}
        sx={sx}
      >
        {day}
      </ButtonBase>
    </EventsTooltip>
  )
}

/** One day of the month grid, today navy. Days with Events hold an `EventDayButton`. */
function DayCell({
  cell,
  today,
  dayEvents,
  toPick,
  selected,
  pressed,
  onPick,
}: {
  cell: CalendarCell
  today: DateKey
  dayEvents: GroupEvent[] | undefined
  /** The Event that picking this day shows (see `eventToPick`), if any. */
  toPick: GroupEvent | undefined
  /** This day's Event is in Next up. */
  selected: boolean
  /** The viewer picked it (see `EventDayButton`). */
  pressed: boolean
  onPick: (event: GroupEvent) => void
}) {
  const isToday = cell.dateKey === today
  const isPast = cell.dateKey !== null && cell.dateKey < today
  return (
    <Box
      component="td"
      aria-current={isToday ? 'date' : undefined}
      sx={{
        height: 44,
        p: 0,
        borderRadius: '8px',
        bgcolor: isToday && !dayEvents ? colors.navy : 'transparent',
        color: isToday ? '#fff' : isPast ? pastDayColor : colors.navyDarker,
        fontWeight: 500,
        fontSize: '0.9rem',
      }}
    >
      {cell.dateKey !== null && dayEvents ? (
        <EventDayButton
          dateKey={cell.dateKey}
          day={cell.day}
          dayEvents={dayEvents}
          isToday={isToday}
          toPick={toPick}
          selected={selected}
          pressed={pressed}
          onPick={onPick}
        />
      ) : (
        cell.day
      )}
    </Box>
  )
}

/** The list under the month grid scrolls past about six Events, so a busy month doesn't push the dialog long. */
const eventListSx = {
  listStyle: 'none',
  m: 0,
  p: 0,
  maxHeight: 288,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  borderRadius: '10px',
  '&:focus-visible': { outline: `2px solid ${colors.navy}`, outlineOffset: 2 },
} as const

/** A row in the list under the month grid. */
const rowSx = {
  width: '100%',
  minHeight: 48,
  px: 1.25,
  gap: 1.5,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-start',
  textAlign: 'left',
  borderRadius: '10px',
  font: 'inherit',
  fontSize: '0.92rem',
} as const

/**
 * One Event in the list under the month grid. Picking it shows it in Next up. `selected`: it is in
 * Next up; `pressed`: the viewer picked it, so screen readers hear it as pressed. Past Events are plain
 * rows with a softer date: they can't go in Next up.
 */
function EventRow({
  event,
  isPast,
  selected,
  pressed,
  onPick,
}: {
  event: GroupEvent
  isPast: boolean
  selected: boolean
  pressed: boolean
  onPick: () => void
}) {
  const content = (
    <>
      <Typography component="span" sx={{ flex: '0 0 56px', color: isPast ? pastDayColor : colors.navy, fontWeight: 700, fontSize: 'inherit' }}>
        {formatShortDay(event.date)}
      </Typography>
      <Typography
        component="span"
        sx={{
          flex: '1 1 auto',
          minWidth: 0,
          fontWeight: 600,
          fontSize: 'inherit',
          overflowWrap: 'anywhere',
          color: event.cancelled ? 'text.secondary' : colors.navyDarker,
          textDecoration: event.cancelled ? 'line-through' : 'none',
        }}
      >
        {event.title}
      </Typography>
      {event.cancelled && (
        <Chip label="Cancelled" size="small" sx={{ bgcolor: '#f3dcd9', color: '#7d1d15', fontWeight: 700 }} />
      )}
      <Typography component="span" sx={{ flexShrink: 0, color: 'text.secondary', fontSize: '0.85rem' }}>
        {formatTime(event.startTime)}
      </Typography>
    </>
  )
  if (isPast) {
    return (
      <Box component="li" sx={rowSx}>
        {content}
      </Box>
    )
  }
  return (
    <li>
      <ButtonBase
        onClick={onPick}
        aria-pressed={pressed}
        sx={{
          ...rowSx,
          bgcolor: selected ? colors.grayLight : 'transparent',
          '&:hover': { bgcolor: selected ? '#d9d7d3' : 'rgba(0,50,100,0.06)' },
        }}
      >
        {content}
      </ButtonBase>
    </li>
  )
}

/**
 * The month Calendar, in the dialog the Group page's Open <Month> opens (see `TwoWeekStrip`), with
 * the same colors as the next two weeks (`dayLook`): today navy, past days softer, days with Events
 * outlined in gold, and the day in Next up tinted gray. Members can step through months, back into
 * Past Events too, and the month's Events are listed under the grid, the one in Next up tinted gray.
 * It opens on the month `initialOffset` months from today's. Picking a day or an Event shows it in
 * Next up and calls `onDone` with its date, which closes the dialog. Hovering or focusing a day
 * with Events (or tapping it, except an upcoming day with one Event) shows their details in a tooltip; past ones can't be picked. The Owner and
 * Site Admins also get Add an Event.
 */
export default function GroupCalendar({
  initialOffset,
  onDone,
}: {
  initialOffset: number
  onDone: (pickedDate?: DateKey) => void
}) {
  const { today, events, loaded, shown, pickedId, canPick, pick, canManage, openEditor } = useGroupEvents()
  const [offset, setOffset] = useState(initialOffset)
  const headingId = useId()
  const start = monthStart(today, offset)
  const weeks = monthWeeks(start)
  const firstDay = toDateKey(start)
  const lastDay = toDateKey(new Date(start.getFullYear(), start.getMonth() + 1, 0))
  // Don't step past the Events the page loaded (see `listGroupEvents`), where months would look empty.
  const canGoBack = loaded.from === null || firstDay > loaded.from
  const canGoForward = loaded.until === null || lastDay < loaded.until

  const byDay = new Map<DateKey, GroupEvent[]>()
  for (const event of events) byDay.set(event.date, [...(byDay.get(event.date) ?? []), event])
  const monthEvents = events.filter((event) => monthOffset(today, event.date) === offset)
  const pickAndClose = (event: GroupEvent) => {
    pick(event.id)
    onDone(event.date)
  }

  return (
    <Stack component="section" aria-labelledby={headingId} spacing={1.5}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography id={headingId} component="h2" aria-live="polite" sx={{ m: 0, flexGrow: 1, fontSize: '1.1rem', fontWeight: 500, color: colors.navyDarker }}>
          {formatMonth(start)}
        </Typography>
        <IconButton
          aria-label="Previous month"
          disabled={!canGoBack}
          onClick={() => setOffset((value) => value - 1)}
          sx={stepButtonSx}
        >
          <ChevronLeftIcon fontSize="small" />
        </IconButton>
        <IconButton
          aria-label="Next month"
          disabled={!canGoForward}
          onClick={() => setOffset((value) => value + 1)}
          sx={stepButtonSx}
        >
          <ChevronRightIcon fontSize="small" />
        </IconButton>
      </Stack>

      <Box
        component="table"
        aria-labelledby={headingId}
        sx={{
          // The spacing also runs around the outside, so pull the edges back in line with the card.
          // It's 2px on phones, so the days stay 44px wide.
          width: { xs: 'calc(100% + 4px)', sm: 'calc(100% + 8px)' },
          tableLayout: 'fixed',
          borderCollapse: 'separate',
          borderSpacing: { xs: '2px', sm: '4px' },
          mx: { xs: '-2px', sm: '-4px' },
          textAlign: 'center',
        }}
      >
        <thead>
          <tr>
            {WEEKDAYS.map((weekday) => (
              <Box
                component="th"
                key={weekday.name}
                scope="col"
                abbr={weekday.name}
                sx={{ color: 'text.secondary', fontSize: '0.75rem', fontWeight: 700, py: 0.5 }}
              >
                {weekday.letter}
              </Box>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0].key}>
              {week.map((cell) => {
                const dayEvents = cell.dateKey === null ? undefined : byDay.get(cell.dateKey)
                return (
                  <DayCell
                    key={cell.key}
                    cell={cell}
                    today={today}
                    dayEvents={dayEvents}
                    toPick={dayEvents && eventToPick(dayEvents, canPick)}
                    selected={shown !== undefined && shown.date === cell.dateKey}
                    pressed={pickedId !== undefined && shown?.date === cell.dateKey}
                    onPick={pickAndClose}
                  />
                )
              })}
            </tr>
          ))}
        </tbody>
      </Box>

      <Divider />
      {monthEvents.length === 0 && (
        <Typography sx={{ color: 'text.secondary', fontSize: '0.9rem' }}>No Events this month</Typography>
      )}
      {monthEvents.length > 0 && (
        <Stack
          component="ul"
          aria-label={`Events in ${formatMonth(start)}`}
          // Focusable so keyboards can scroll it, even when it holds only past Events (which aren't buttons).
          tabIndex={0}
          sx={eventListSx}
        >
          {monthEvents.map((event) => (
            <EventRow
              key={event.id}
              event={event}
              isPast={!canPick(event)}
              selected={event === shown}
              pressed={event.id === pickedId}
              onPick={() => pickAndClose(event)}
            />
          ))}
        </Stack>
      )}
      {!canGoBack && (
        <Typography sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>Older Events aren’t shown.</Typography>
      )}
      {canManage && (
        <Button
          variant="outlined"
          startIcon={<AddIcon />}
          onClick={() => {
            onDone()
            openEditor()
          }}
          sx={panelButtonSx}
        >
          Add an Event
        </Button>
      )}
    </Stack>
  )
}
