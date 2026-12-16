import { Box, Stack } from '@mui/material'
import type { DateKey, TimeOfDay } from '../../lib/calendar'
import type { GroupRole } from '../../lib/viewer'
import type { MembersOnlyContent } from '../../types/group'
import GroupAnnouncements from './GroupAnnouncements'
import GroupCalendar from './GroupCalendar'
import GroupEventsProvider from './GroupEvents'
import JoinPrompt from './JoinPrompt'
import JoinRequestsCard from './JoinRequestsCard'
import MembersCard from './MembersCard'
import NextUpCard from './NextUpCard'

interface Props {
  groupId: string
  groupName: string
  role: GroupRole
  /** The viewer is the Owner or a Site Admin, so they can post, edit, and delete Announcements. */
  canManageAnnouncements: boolean
  /** The viewer is the Owner or a Site Admin, so they can add, edit, cancel, and delete Events. */
  canManageEvents: boolean
  /** Null for non-members (Site Admins excepted): the server never loads members-only content for them. */
  content: MembersOnlyContent | null
  /** Today and the time of day on the server, in US Eastern time, for the first render. */
  today: DateKey
  nowTime: TimeOfDay
}

/**
 * The members-only part of the Group page, below the About row (design G). Members, the Owner, and
 * Site Admins get Next up, Latest Announcements, the Calendar, and the Members list. Everyone else gets the
 * join prompt in place of Next up and locked, grayed-out versions of the rest. On private Groups,
 * the Owner and Site Admins also get the invite link and Requests to join card under Members, and non-members never reach
 * this section (they get `PrivateGroupLock`). Next up and the Calendar share the upcoming Events
 * through `GroupEventsProvider`.
 */
export default function MembersOnlySection({
  groupId,
  groupName,
  role,
  canManageAnnouncements,
  canManageEvents,
  content,
  today,
  nowTime,
}: Props) {
  const locked = content === null

  return (
    <GroupEventsProvider
      groupId={groupId}
      events={content?.events ?? []}
      serverToday={today}
      serverTime={nowTime}
      canManage={!locked && canManageEvents}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ alignItems: { md: 'flex-start' }, mt: { xs: 4, md: 5 } }}>
        <Stack spacing={3} sx={{ flex: { md: '2 1 520px' }, minWidth: 0 }}>
          {locked ? (
            <JoinPrompt groupId={groupId} status={role === 'visitor' ? 'visitor' : 'user'} />
          ) : (
            <NextUpCard />
          )}
          {/* Keyed on `locked` so joining starts it from the Announcements the page just loaded. */}
          <GroupAnnouncements
            key={locked ? 'locked' : 'open'}
            groupId={groupId}
            feed={content?.announcements ?? null}
            canManage={canManageAnnouncements}
          />
        </Stack>
        <Box sx={{ flex: { md: '1 1 340px' }, minWidth: 0 }}>
          <Stack spacing={3}>
            {/* Keyed on `locked` so joining (or rejoining) always starts on this month. */}
            <GroupCalendar key={locked ? 'locked' : 'open'} locked={locked} />
            <MembersCard groupId={groupId} groupName={groupName} members={content?.members ?? null} />
            {content?.requests && <JoinRequestsCard groupId={groupId} requests={content.requests} />}
          </Stack>
        </Box>
      </Stack>
    </GroupEventsProvider>
  )
}
