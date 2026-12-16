'use client'

import { Box, Button, Stack, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import EventOutlinedIcon from '@mui/icons-material/EventOutlined'
import { dateBadge, formatDay, formatTimeRange } from '../../lib/calendar'
import { colors } from '../../theme'
import type { GroupEvent } from '../../types/group'
import { sectionLabelSx } from './styles'
import { useGroupEvents } from './useGroupEvents'

const badgeSx = {
  width: 96,
  height: 104,
  flexShrink: 0,
  borderRadius: '14px',
  bgcolor: '#fff',
  color: colors.navy,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
} as const

/** A quieter outlined button on the navy card (Edit Event). */
const cardButtonSx = {
  alignSelf: 'flex-start',
  minHeight: 44,
  color: '#fff',
  borderColor: 'rgba(255,255,255,0.5)',
  '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' },
} as const

/** What the small gold line above the title says about the shown Event. */
function kicker(event: GroupEvent, isNext: boolean, isOver: boolean): string {
  if (event.cancelled) return 'Cancelled'
  if (isOver) return 'Earlier today'
  return isNext ? 'Next up' : 'Coming up'
}

/** The shown Event: its date badge, title, day and time, place, and details. */
function EventDetails({ event, isNext, isOver }: { event: GroupEvent; isNext: boolean; isOver: boolean }) {
  const badge = dateBadge(event.date)
  return (
    <>
      <Box sx={badgeSx} aria-hidden="true">
        <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.12em' }}>{badge.month}</Typography>
        <Typography variant="h3" component="span" sx={{ fontSize: '3.2rem', lineHeight: 0.95 }}>
          {badge.day}
        </Typography>
      </Box>
      <Stack spacing={0.75} sx={{ flex: '1 1 260px', minWidth: 0 }}>
        <Typography id="next-up-heading" component="h2" sx={{ ...sectionLabelSx, m: 0, color: colors.goldLight }}>
          {kicker(event, isNext, isOver)}
        </Typography>
        <Typography
          variant="h3"
          component="p"
          // Only the title is announced when another Event is picked, not the whole card.
          aria-live="polite"
          sx={{
            fontSize: { xs: '2rem', md: '2.4rem' },
            lineHeight: 1,
            overflowWrap: 'anywhere',
            textDecoration: event.cancelled ? 'line-through' : 'none',
          }}
        >
          {event.title}
        </Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.88)' }}>
          {formatDay(event.date)}, {formatTimeRange(event.startTime, event.endTime)} · {event.location}
        </Typography>
        {event.description && (
          <Typography
            sx={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.95rem', lineHeight: 1.55, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}
          >
            {event.description}
          </Typography>
        )}
      </Stack>
    </>
  )
}

/**
 * The navy card at the top of the members-only area: the Group's next Event (date, title, time,
 * place, details), or the one the viewer picked on the Calendar. Cancelled Events only show here when
 * picked, marked cancelled. The Owner and Site Admins get Edit Event, or Add an Event when there are none.
 */
export default function NextUpCard() {
  const { shown, shownIsNext, shownIsOver, canManage, openEditor } = useGroupEvents()

  return (
    <Box
      component="section"
      aria-labelledby="next-up-heading"
      sx={{
        bgcolor: colors.navy,
        color: '#fff',
        borderRadius: '18px',
        p: { xs: 3, md: 3.5 },
        display: 'flex',
        flexWrap: 'wrap',
        gap: 3,
        alignItems: 'center',
      }}
    >
      {shown ? (
        <>
          <EventDetails event={shown} isNext={shownIsNext} isOver={shownIsOver} />
          {canManage && (
            <Button variant="outlined" onClick={() => openEditor(shown)} sx={cardButtonSx}>
              Edit Event
            </Button>
          )}
        </>
      ) : (
        <>
          <Box sx={badgeSx}>
            <EventOutlinedIcon sx={{ fontSize: 44 }} />
          </Box>
          <Stack spacing={0.75} sx={{ flex: '1 1 260px', minWidth: 0 }}>
            <Typography id="next-up-heading" component="h2" sx={{ ...sectionLabelSx, m: 0, color: colors.goldLight }}>
              Next up
            </Typography>
            <Typography variant="h3" component="p" sx={{ fontSize: { xs: '2rem', md: '2.4rem' }, lineHeight: 1 }}>
              No upcoming Events yet
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.95rem', lineHeight: 1.55 }}>
              {canManage
                ? 'Add a workout, race, or social and it shows up here and on the Calendar.'
                : 'When the Group posts a workout, race, or social, it shows up here and on the Calendar.'}
            </Typography>
            {canManage && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => openEditor()}
                sx={{ alignSelf: 'flex-start', minHeight: 44, mt: 1, bgcolor: '#fff', color: colors.navy, '&:hover': { bgcolor: colors.bone } }}
              >
                Add an Event
              </Button>
            )}
          </Stack>
        </>
      )}
    </Box>
  )
}
