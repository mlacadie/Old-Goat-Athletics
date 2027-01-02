'use client'

import { useState, type ReactElement, type SyntheticEvent } from 'react'
import { Stack, Tooltip, Typography } from '@mui/material'
import { formatDay, formatTimeRange } from '../../lib/calendar'
import { colors } from '../../theme'
import type { GroupEvent } from '../../types/group'
import { bodyTextColor, hairline } from './styles'

/** Cuts the details to a few lines, so a long description doesn't fill the screen. */
const clampSx = { display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as const

/** One Event in the tooltip: title, when, where, and the start of its details. */
function EventSummary({ event }: { event: GroupEvent }) {
  return (
    <Stack spacing={0.25}>
      <Typography
        component="span"
        sx={{
          fontWeight: 700,
          fontSize: '0.9rem',
          color: event.cancelled ? 'text.secondary' : colors.navyDarker,
          textDecoration: event.cancelled ? 'line-through' : 'none',
          overflowWrap: 'anywhere',
        }}
      >
        {event.title}
      </Typography>
      {event.cancelled && (
        <Typography component="span" sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#7d1d15' }}>
          Cancelled
        </Typography>
      )}
      <Typography component="span" sx={{ fontSize: '0.8rem', color: bodyTextColor }}>
        {formatDay(event.date)}, {formatTimeRange(event.startTime, event.endTime)}
      </Typography>
      {event.location && (
        <Typography component="span" sx={{ fontSize: '0.8rem', color: bodyTextColor, overflowWrap: 'anywhere' }}>
          {event.location}
        </Typography>
      )}
      {event.description && (
        <Typography component="span" sx={{ ...clampSx, fontSize: '0.8rem', color: 'text.secondary', whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
          {event.description}
        </Typography>
      )}
    </Stack>
  )
}

/**
 * A day's Events, in a tooltip shown on hover or focus: title, when, where, and the start of the
 * details. Every day with Events on the next two weeks and the Calendar has one. A finger tap shows it
 * too, except on a `pickable` day with one Event: the tap shows that Event in Next up, which already
 * has its details. A day with more Events keeps it, since Next up shows only one of them.
 */
export default function EventsTooltip({
  events,
  pickable = false,
  children,
}: {
  events: GroupEvent[]
  pickable?: boolean
  children: ReactElement
}) {
  const [open, setOpen] = useState(false)
  // Decided by what opened it, not by the device, so a touchscreen laptop's finger taps count as
  // taps. After a touch, MUI ignores the mouseover the browser fires too.
  const handleOpen = (event: SyntheticEvent) => {
    if (pickable && events.length === 1 && event.type === 'touchstart') return
    setOpen(true)
  }
  return (
    <Tooltip
      describeChild
      open={open}
      onOpen={handleOpen}
      onClose={() => setOpen(false)}
      enterTouchDelay={0}
      leaveTouchDelay={5000}
      title={
        <Stack spacing={1.25}>
          {events.map((event) => (
            <EventSummary key={event.id} event={event} />
          ))}
        </Stack>
      }
      slotProps={{
        tooltip: {
          sx: {
            bgcolor: '#fff',
            color: colors.navyDarker,
            border: hairline,
            borderRadius: '10px',
            boxShadow: '0 8px 24px rgba(0,20,42,0.16)',
            p: 1.5,
            maxWidth: 280,
          },
        },
      }}
    >
      {children}
    </Tooltip>
  )
}
