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
  type CalendarCell,
  type DateKey,
} from '../../lib/calendar'
import type { GroupEvent } from '../../types/group'
import { panelButtonSx } from './styles'
import { useGroupEvents } from './useGroupEvents'

const WEEKDAYS = [
  { letter: 'S', name: 'Sunday' },
  { letter: 'M', name: 'Monday' },
  { letter: 'T', name: 'Tuesday' },
  { letter: 'W', name: 'Wednesday' },
  { letter: 'T', name: 'Thursday' },
  { letter: 'F', name: 'Friday' },
  { letter: 'S', name: 'Saturday' },
]

const navButtonSx = {
  width: 44,
  height: 44,
  border: `1px solid ${colors.grayLight}`,
  color: colors.navy,
} as const

/** The dot under a day with Events: white on the picked day, gray when every Event that day is cancelled. */
function dotColor(dayEvents: GroupEvent[], selected: boolean): string {
  if (selected) return '#fff'
  return dayEvents.every((event) => event.cancelled) ? colors.gray : colors.gold
}

/** A day with Events: a button that shows its first Event (the first not cancelled, if any) in Next up. */
function EventDayButton({
  dateKey,
  day,
  dayEvents,
  selected,
  pressed,
  onPick,
}: {
  dateKey: DateKey
  day: number | null
  dayEvents: GroupEvent[]
  selected: boolean
  /** The viewer picked this day's Event (not just shown by default), for screen readers. */
  pressed: boolean
  onPick: (event: GroupEvent) => void
}) {
  const titles = dayEvents.map((event) => (event.cancelled ? `${event.title} (cancelled)` : event.title)).join(', ')
  return (
    <ButtonBase
      onClick={() => onPick(dayEvents.find((event) => !event.cancelled) ?? dayEvents[0])}
      aria-label={`${formatLongDay(dateKey)}: ${titles}`}
      aria-pressed={pressed}
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        borderRadius: '9px',
        font: 'inherit',
        fontWeight: 700,
        bgcolor: selected ? colors.navy : 'transparent',
        color: selected ? '#fff' : colors.navyDarker,
        '&:hover': { bgcolor: selected ? colors.navy : 'rgba(0,50,100,0.08)' },
      }}
    >
      {day}
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          position: 'absolute',
          left: '50%',
          bottom: 5,
          width: 6,
          height: 6,
          ml: '-3px',
          borderRadius: '50%',
          bgcolor: dotColor(dayEvents, selected),
        }}
      />
    </ButtonBase>
  )
}

/** One day of the month grid, today outlined. Days with Events hold an `EventDayButton`. */
function DayCell({
  cell,
  today,
  dayEvents,
  selected,
  pressed,
  onPick,
}: {
  cell: CalendarCell
  today: DateKey
  dayEvents: GroupEvent[] | undefined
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
        borderRadius: '10px',
        border: `1px solid ${isToday && !selected ? colors.navy : 'transparent'}`,
        color: isPast ? '#6b7584' : colors.navyDarker,
        fontWeight: isToday ? 700 : 500,
        fontSize: '0.9rem',
      }}
    >
      {cell.dateKey !== null && dayEvents ? (
        <EventDayButton
          dateKey={cell.dateKey}
          day={cell.day}
          dayEvents={dayEvents}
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

/**
 * One Event in the list under the month grid. Picking it shows it in Next up. `selected`: it is in
 * Next up; `pressed`: the viewer picked it, so screen readers hear it as pressed.
 */
function EventRow({
  event,
  selected,
  pressed,
  onPick,
}: {
  event: GroupEvent
  selected: boolean
  pressed: boolean
  onPick: () => void
}) {
  return (
    <li>
      <ButtonBase
        onClick={onPick}
        aria-pressed={pressed}
        sx={{
          width: '100%',
          minHeight: 48,
          px: 1.25,
          gap: 1.5,
          justifyContent: 'flex-start',
          textAlign: 'left',
          borderRadius: '10px',
          font: 'inherit',
          fontSize: '0.92rem',
          bgcolor: selected ? 'rgba(0,50,100,0.08)' : 'transparent',
          '&:hover': { bgcolor: 'rgba(0,50,100,0.08)' },
        }}
      >
        <Typography component="span" sx={{ flex: '0 0 56px', color: colors.navy, fontWeight: 700, fontSize: 'inherit' }}>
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
      </ButtonBase>
    </li>
  )
}

/**
 * The month Calendar, in the dialog the Group page's Open <Month> opens (see `TwoWeekStrip`), today
 * outlined. Members can step through months; days with upcoming Events get a dot (gold, or gray when
 * every Event that day is cancelled), and the month's upcoming Events are listed under the grid.
 * Picking a day or an Event shows it in Next up and calls `onDone`, which closes the dialog. The
 * Owner and Site Admins also get Add an Event.
 */
export default function GroupCalendar({ onDone }: { onDone: () => void }) {
  const { today, upcoming, shown, pickedId, pick, canManage, openEditor } = useGroupEvents()
  const [offset, setOffset] = useState(0)
  const headingId = useId()
  const start = monthStart(today, offset)
  const weeks = monthWeeks(start)

  const byDay = new Map<DateKey, GroupEvent[]>()
  for (const event of upcoming) byDay.set(event.date, [...(byDay.get(event.date) ?? []), event])
  const monthEvents = upcoming.filter((event) => monthOffset(today, event.date) === offset)
  const pickAndClose = (eventId: string) => {
    pick(eventId)
    onDone()
  }

  return (
    <Stack component="section" aria-labelledby={headingId} spacing={1.5}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography id={headingId} component="h2" aria-live="polite" sx={{ m: 0, flexGrow: 1, fontSize: '1.1rem', fontWeight: 500, color: colors.navyDarker }}>
          {formatMonth(start)}
        </Typography>
        <IconButton aria-label="Previous month" onClick={() => setOffset((value) => value - 1)} sx={navButtonSx}>
          <ChevronLeftIcon fontSize="small" />
        </IconButton>
        <IconButton aria-label="Next month" onClick={() => setOffset((value) => value + 1)} sx={navButtonSx}>
          <ChevronRightIcon fontSize="small" />
        </IconButton>
      </Stack>

      <Box
        component="table"
        aria-labelledby={headingId}
        sx={{
          // The 4px spacing also runs around the outside, so pull the edges back in line with the card.
          width: 'calc(100% + 8px)',
          tableLayout: 'fixed',
          borderCollapse: 'separate',
          borderSpacing: '4px',
          mx: '-4px',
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
              {week.map((cell) => (
                <DayCell
                  key={cell.key}
                  cell={cell}
                  today={today}
                  dayEvents={cell.dateKey === null ? undefined : byDay.get(cell.dateKey)}
                  selected={shown !== undefined && shown.date === cell.dateKey}
                  pressed={pickedId !== undefined && shown?.date === cell.dateKey}
                  onPick={(event) => pickAndClose(event.id)}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </Box>

      <Divider />
      {monthEvents.length === 0 && (
        <Typography sx={{ color: 'text.secondary', fontSize: '0.9rem' }}>No upcoming Events this month</Typography>
      )}
      {monthEvents.length > 0 && (
        <Stack component="ul" aria-label={`Upcoming Events in ${formatMonth(start)}`} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {monthEvents.map((event) => (
            <EventRow
              key={event.id}
              event={event}
              selected={event === shown}
              pressed={event.id === pickedId}
              onPick={() => pickAndClose(event.id)}
            />
          ))}
        </Stack>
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
