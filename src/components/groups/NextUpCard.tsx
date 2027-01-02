'use client'

import { useState, type ReactNode } from 'react'
import { Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Stack, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import EventOutlinedIcon from '@mui/icons-material/EventOutlined'
import { dateBadge, formatDay, formatTimeRange } from '../../lib/calendar'
import { colors } from '../../theme'
import type { GroupEvent } from '../../types/group'
import { bodyTextColor, hairline, panelButtonSx } from './styles'
import { useGroupEvents } from './useGroupEvents'

/** Gold dark enough for small text on white (5:1). */
const KICKER_GOLD = '#8a6414'

/**
 * Next up keeps one height for most Events, so the page doesn't jump when another day is picked. It's a
 * minimum in rem, so the card still grows with larger text or a long location instead of cutting off.
 * Phones get room for the time and place to take two lines.
 */
const CARD_MIN_HEIGHT = { xs: '12.5rem', sm: '11rem' } as const

/** Cuts text to one line with an ellipsis. */
const oneLineSx = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' } as const

/** What the small gold line above the title says about the shown Event. */
function kicker(event: GroupEvent, isNext: boolean, isOver: boolean): string {
  if (event.cancelled) return 'Cancelled'
  if (isOver) return 'Earlier today'
  return isNext ? 'Next up' : 'Coming up'
}

/** A ticket: the navy stub on the left (the date, or an icon when there's no Event), then the details. */
function Ticket({ stub, children }: { stub: ReactNode; children: ReactNode }) {
  return (
    <Box
      component="section"
      aria-labelledby="next-up-heading"
      sx={{
        display: 'flex',
        minHeight: CARD_MIN_HEIGHT,
        bgcolor: '#fff',
        border: hairline,
        borderRadius: '16px',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          width: { xs: 88, sm: 128 },
          flexShrink: 0,
          bgcolor: colors.navy,
          color: '#fff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: '"Bebas Neue", sans-serif',
          lineHeight: 1,
        }}
      >
        {stub}
      </Box>
      <Stack
        spacing={0.75}
        sx={{ flex: 1, minWidth: 0, justifyContent: 'center', alignItems: 'flex-start', px: { xs: 2.5, sm: 4 }, py: 2 }}
      >
        {children}
      </Stack>
    </Box>
  )
}

function Kicker({ children }: { children: string }) {
  return (
    <Typography id="next-up-heading" component="h2" sx={{ m: 0, fontSize: '0.9rem', fontWeight: 500, color: KICKER_GOLD }}>
      {children}
    </Typography>
  )
}

/** The shown Event's date, for the stub: "Sat", "9", "Jan". Read out in full in the details instead. */
function DateStub({ dateKey }: { dateKey: string }) {
  const badge = dateBadge(dateKey)
  return (
    <Box aria-hidden="true" sx={{ display: 'contents' }}>
      <Box component="span" sx={{ fontSize: { xs: '1.1rem', sm: '1.35rem' }, color: colors.goldLight }}>
        {badge.weekday}
      </Box>
      <Box component="span" sx={{ fontSize: { xs: '3.5rem', sm: '4.75rem' }, lineHeight: 0.9 }}>
        {badge.day}
      </Box>
      <Box component="span" sx={{ fontSize: { xs: '1.1rem', sm: '1.35rem' }, color: '#b9c3d0' }}>
        {badge.month}
      </Box>
    </Box>
  )
}

/** "Sat, Jan 9, 8:00 to 9:30 AM · Schenley Oval track", or just the date and time without a location. */
function whenAndWhere(event: GroupEvent): string {
  const when = `${formatDay(event.date)}, ${formatTimeRange(event.startTime, event.endTime)}`
  return event.location ? `${when} · ${event.location}` : when
}

/** The whole Event, with its details, from View details. */
function EventDetailsDialog({ event, open, onClose }: { event: GroupEvent; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="event-details-title">
      <DialogTitle id="event-details-title" sx={{ pr: 7, pb: 1 }}>
        <Box
          component="span"
          sx={{
            display: 'block',
            fontFamily: '"Bebas Neue", sans-serif',
            fontSize: '2.25rem',
            lineHeight: 1,
            color: colors.navyDarker,
            overflowWrap: 'anywhere',
            textDecoration: event.cancelled ? 'line-through' : 'none',
          }}
        >
          {event.title}
        </Box>
      </DialogTitle>
      <IconButton aria-label="Close" onClick={onClose} sx={{ position: 'absolute', right: 8, top: 8, width: 44, height: 44 }}>
        <CloseIcon />
      </IconButton>
      <DialogContent>
        <Stack spacing={2}>
          <Typography sx={{ color: bodyTextColor }}>
            {event.cancelled && 'Cancelled · '}
            {whenAndWhere(event)}
          </Typography>
          <Typography sx={{ color: bodyTextColor, lineHeight: 1.65, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
            {event.description}
          </Typography>
        </Stack>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Next up, under the two-week strip: a ticket of one steady height for the Group's next Event (date,
 * title, time, and place), or the one the viewer picked on the strip or the Calendar. Its details open
 * in a dialog from View details. Cancelled Events only show here when picked, marked cancelled. The
 * Owner and Site Admins also get Edit Event (they add Events from the strip above).
 */
export default function NextUpCard() {
  const { shown, shownIsNext, shownIsOver, canManage, openEditor } = useGroupEvents()
  const [detailsOpen, setDetailsOpen] = useState(false)

  if (!shown) {
    return (
      <Ticket stub={<EventOutlinedIcon aria-hidden="true" sx={{ fontSize: 40 }} />}>
        <Kicker>Next up</Kicker>
        <Typography variant="h3" component="p" sx={{ fontSize: { xs: '1.75rem', md: '2.25rem' }, lineHeight: 1, color: colors.navyDarker }}>
          No upcoming Events yet
        </Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: '0.95rem', lineHeight: 1.5 }}>
          {canManage
            ? 'Add a workout, race, or social with Add an Event above.'
            : 'When the Group posts a workout, race, or social, it shows up here.'}
        </Typography>
      </Ticket>
    )
  }

  return (
    <Ticket stub={<DateStub dateKey={shown.date} />}>
      <Kicker>{kicker(shown, shownIsNext, shownIsOver)}</Kicker>
      <Typography
        variant="h3"
        component="p"
        // Only the title is announced when another Event is picked, not the whole card.
        aria-live="polite"
        title={shown.title}
        sx={{
          ...oneLineSx,
          fontSize: { xs: '1.9rem', md: '2.5rem' },
          lineHeight: 1.05,
          color: colors.navyDarker,
          textDecoration: shown.cancelled ? 'line-through' : 'none',
        }}
      >
        {shown.title}
      </Typography>
      {/* Wraps rather than cutting off, so the location always shows, even on phones. */}
      <Typography sx={{ maxWidth: '100%', overflowWrap: 'anywhere', color: bodyTextColor, fontSize: '0.95rem' }}>
        {whenAndWhere(shown)}
      </Typography>
      {(shown.description || canManage) && (
        <Stack direction="row" spacing={1} sx={{ ml: -1 }}>
          {shown.description && (
            <Button onClick={() => setDetailsOpen(true)} sx={{ ...panelButtonSx, px: 1 }}>
              View details
            </Button>
          )}
          {canManage && (
            <Button onClick={() => openEditor(shown)} sx={{ ...panelButtonSx, px: 1 }}>
              Edit Event
            </Button>
          )}
        </Stack>
      )}
      {shown.description && (
        <EventDetailsDialog event={shown} open={detailsOpen} onClose={() => setDetailsOpen(false)} />
      )}
    </Ticket>
  )
}
