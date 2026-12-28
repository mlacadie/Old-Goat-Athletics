import { colors } from '../../theme'

/** The small uppercase label above a form section (e.g. "Links" on Add a Group). Not used on the Group page. */
export const sectionLabelSx = {
  color: colors.navy,
  fontWeight: 700,
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  fontSize: '0.75rem',
} as const

/** A hairline in the Group page's members-only area. */
export const hairline = '1px solid rgba(0,20,42,0.08)'

/** Body text on the Group page, a step softer than headings. */
export const bodyTextColor = '#3a4556'

/** The Group page's buttons are rounded rectangles, not the site's pills. */
const groupButtonShape = { borderRadius: '8px' } as const

/** A white button on the Group page's dark hero (Join Group, Edit Group). */
export const heroButtonSx = {
  ...groupButtonShape,
  flexShrink: 0,
  minHeight: 44,
  bgcolor: '#fff',
  color: colors.navy,
  '&:hover': { bgcolor: colors.bone },
} as const

/** A quieter outlined button on the Group page's dark hero (Leave). */
export const heroOutlinedButtonSx = {
  ...groupButtonShape,
  flexShrink: 0,
  minHeight: 44,
  color: '#fff',
  borderColor: 'rgba(246,244,239,0.3)',
  '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' },
} as const

/** A Group card's action buttons (View Group, Join, Request to join), which share its width. */
export const cardActionButtonSx = { flex: 1, px: 1.5, whiteSpace: 'nowrap' } as const

/** The button in the members-only join prompt and the private Group lock. */
export const promptButtonSx = { ...groupButtonShape, minHeight: 48, px: 3 } as const

/** A contained or outlined button in the members-only area (New Announcement, Add an Event, Edit Event). */
export const panelButtonSx = { ...groupButtonShape, minHeight: 44 } as const

/** A white card in the Group page's members-only area (Announcements, Members, the join prompt). */
export const panelSx = {
  bgcolor: '#fff',
  border: hairline,
  borderRadius: '16px',
  p: 3,
} as const

/** A card's heading in the members-only area ("Announcements", "Members"). */
export const panelHeadingSx = {
  m: 0,
  fontSize: '1.25rem',
  fontWeight: 500,
  color: colors.navyDarker,
} as const

/** The arrows that step the next two weeks and the month Calendar back and forward. */
export const stepButtonSx = {
  width: 44,
  height: 44,
  border: `1px solid ${colors.grayLight}`,
  color: colors.navy,
} as const

/** A past day's number on the strip and the Calendar: softer than other days, still 4.5:1 on white. */
export const pastDayColor = '#6b7584'

/**
 * How a day looks in the next two weeks and the month Calendar. Today is navy, and past days have
 * softer numbers. A day with Events gets a solid gold outline (the brand gold on navy, a shade darker
 * on white so it stands out 3:1; gray when every Event that day is cancelled). The day whose Event is
 * in Next up gets a gray tint, unless it's today, which stays navy.
 */
export function dayLook({
  isToday,
  isPast = false,
  hasEvents,
  allCancelled = false,
  shown = false,
}: {
  isToday: boolean
  isPast?: boolean
  hasEvents: boolean
  allCancelled?: boolean
  shown?: boolean
}) {
  const background = isToday ? colors.navy : shown ? colors.grayLight : '#fff'
  const outline = !hasEvents
    ? isToday
      ? colors.navy
      : 'rgba(0,20,42,0.08)'
    : allCancelled
      ? colors.gray
      : isToday
        ? colors.gold
        : '#b8892a'
  return {
    bgcolor: background,
    color: isToday ? '#fff' : isPast ? pastDayColor : colors.navyDarker,
    border: `${hasEvents ? 2 : 1}px solid ${outline}`,
    // Past days only show a tooltip, so they don't look clickable.
    '&:hover': hasEvents && !isPast ? { bgcolor: isToday ? colors.navyDark : shown ? '#d9d7d3' : 'rgba(0,50,100,0.06)' } : undefined,
  }
}
