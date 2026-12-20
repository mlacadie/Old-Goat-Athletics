'use client'

import { useState } from 'react'
import { Box, Button, ButtonBase, Dialog, DialogContent, DialogTitle, IconButton, Stack, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import CloseIcon from '@mui/icons-material/Close'
import { colors } from '../../theme'
import { daysFrom, formatLongDay, monthName, type DateKey, type StripDay } from '../../lib/calendar'
import type { GroupEvent } from '../../types/group'
import GroupCalendar from './GroupCalendar'
import { hairline } from './styles'
import { useGroupEvents } from './useGroupEvents'

/** How many days the strip shows, starting today. */
const STRIP_DAYS = 14

/**
 * The gold outline on days with Events: the brand gold on navy (today), and a shade darker on white,
 * so it stands out 3:1 against the page.
 */
const EVENT_OUTLINE_ON_NAVY = colors.gold
const EVENT_OUTLINE_ON_WHITE = '#b8892a'

/** Today is navy, so it reads as "now" in the strip, with or without Events. */
const todaySx = { bgcolor: colors.navy, color: '#fff' } as const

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
 * A day with Events: a button with a solid gold outline (gray when every Event that day is cancelled)
 * that shows its first Event (the first not cancelled, if any) in Next up. Navy when it's today.
 */
function EventDay({
  day,
  dayEvents,
  isToday,
  pressed,
  onPick,
}: {
  day: StripDay
  dayEvents: GroupEvent[]
  isToday: boolean
  pressed: boolean
  onPick: (event: GroupEvent) => void
}) {
  const allCancelled = dayEvents.every((event) => event.cancelled)
  const outline = allCancelled ? colors.gray : isToday ? EVENT_OUTLINE_ON_NAVY : EVENT_OUTLINE_ON_WHITE
  const titles = dayEvents.map((event) => (event.cancelled ? `${event.title} (cancelled)` : event.title)).join(', ')
  return (
    <ButtonBase
      onClick={() => onPick(dayEvents.find((event) => !event.cancelled) ?? dayEvents[0])}
      aria-label={`${formatLongDay(day.dateKey)}: ${titles}`}
      aria-pressed={pressed}
      aria-current={isToday ? 'date' : undefined}
      sx={{
        ...cellSx,
        width: '100%',
        ...(isToday ? todaySx : { bgcolor: '#fff', color: colors.navyDarker }),
        border: `2px solid ${outline}`,
        transition: 'background-color 150ms cubic-bezier(0.22, 1, 0.36, 1)',
        '&:hover': { bgcolor: isToday ? colors.navyDark : 'rgba(0,50,100,0.06)' },
        '&:focus-visible': { outline: `2px solid ${colors.navy}`, outlineOffset: 2 },
      }}
    >
      <DayLabel day={day} />
    </ButtonBase>
  )
}

/**
 * The next two weeks above Next up, today first and navy. Days with Events have a gold outline and are
 * buttons that show their Event in Next up; the others are plain. Open <Month> shows the month Calendar in a dialog, which closes
 * once something is picked there. The Owner and Site Admins also get Add an Event.
 */
export default function TwoWeekStrip() {
  const { today, upcoming, shown, pickedId, pick, canManage, openEditor } = useGroupEvents()
  const [calendarOpen, setCalendarOpen] = useState(false)
  const days = daysFrom(today, STRIP_DAYS)

  const byDay = new Map<DateKey, GroupEvent[]>()
  for (const event of upcoming) byDay.set(event.date, [...(byDay.get(event.date) ?? []), event])

  return (
    <Box component="section" aria-labelledby="two-weeks-heading">
      <Stack direction="row" useFlexGap spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', minHeight: 44 }}>
        <Typography id="two-weeks-heading" component="h2" sx={{ m: 0, mr: 'auto', fontSize: '1.125rem', fontWeight: 500 }}>
          Next two weeks
        </Typography>
        {canManage && (
          <Button startIcon={<AddIcon />} onClick={() => openEditor()} sx={{ minHeight: 44, borderRadius: '8px' }}>
            Add an Event
          </Button>
        )}
        <Button onClick={() => setCalendarOpen(true)} sx={{ minHeight: 44, borderRadius: '8px' }}>
          Open {monthName(today)}
        </Button>
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(7, minmax(0, 1fr))', sm: `repeat(${STRIP_DAYS}, minmax(0, 1fr))` },
          gap: 0.5,
          mt: 1,
        }}
      >
        {days.map((day) => {
          const dayEvents = byDay.get(day.dateKey)
          if (dayEvents) {
            return (
              <EventDay
                key={day.dateKey}
                day={day}
                dayEvents={dayEvents}
                isToday={day.dateKey === today}
                pressed={pickedId !== undefined && shown?.date === day.dateKey}
                onPick={(event) => pick(event.id)}
              />
            )
          }
          const isToday = day.dateKey === today
          return (
            <Box
              key={day.dateKey}
              aria-hidden="true"
              sx={{
                ...cellSx,
                ...(isToday ? todaySx : { bgcolor: '#fff', color: colors.navyDarker }),
                border: isToday ? `1px solid ${colors.navy}` : hairline,
              }}
            >
              <DayLabel day={day} />
            </Box>
          )
        })}
      </Box>

      <Dialog open={calendarOpen} onClose={() => setCalendarOpen(false)} fullWidth maxWidth="xs" aria-labelledby="calendar-dialog-title">
        <DialogTitle id="calendar-dialog-title" sx={{ pr: 7 }}>
          Calendar
        </DialogTitle>
        <IconButton
          aria-label="Close"
          onClick={() => setCalendarOpen(false)}
          sx={{ position: 'absolute', right: 8, top: 8, width: 44, height: 44 }}
        >
          <CloseIcon />
        </IconButton>
        <DialogContent sx={{ pt: 0 }}>
          <GroupCalendar onDone={() => setCalendarOpen(false)} />
        </DialogContent>
      </Dialog>
    </Box>
  )
}
