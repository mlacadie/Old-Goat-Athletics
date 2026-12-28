import { Box, Stack } from '@mui/material'
import type { DateKey, TimeOfDay } from '../../lib/calendar'
import type { GroupRole } from '../../lib/viewer'
import type { MembersOnlyContent } from '../../types/group'
import GroupAnnouncements from './GroupAnnouncements'
import GroupEventsProvider from './GroupEvents'
import JoinPrompt from './JoinPrompt'
import JoinRequestsCard from './JoinRequestsCard'
import MembersCard from './MembersCard'
import NextUpCard from './NextUpCard'
import TwoWeekStrip from './TwoWeekStrip'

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
 * The members-only part of the Group page, below the About row (design C1). Members, the Owner, and
 * Site Admins get the next two weeks of days above Next up, then Announcements, with the Members list
 * beside them. On private Groups, the Owner and Site Admins also get the invite link and Requests to
 * join card under Members. Everyone else gets one join prompt in place of all of it (non-members of
 * private Groups never reach this section: they get `PrivateGroupLock`). The strip, Next up, and the
 * month Calendar it opens share the upcoming Events through `GroupEventsProvider`.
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
  if (content === null) {
    return <JoinPrompt groupId={groupId} status={role === 'visitor' ? 'visitor' : 'user'} />
  }

  return (
    <GroupEventsProvider
      groupId={groupId}
      events={content.events}
      loaded={content.eventsLoaded}
      serverToday={today}
      serverTime={nowTime}
      canManage={canManageEvents}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 2fr) minmax(0, 1fr)' },
          gap: { xs: 5, md: 6 },
          alignItems: 'start',
        }}
      >
        <Stack spacing={5} sx={{ minWidth: 0 }}>
          <Stack spacing={2}>
            <TwoWeekStrip />
            <NextUpCard />
          </Stack>
          <GroupAnnouncements groupId={groupId} feed={content.announcements} canManage={canManageAnnouncements} />
        </Stack>
        <Stack spacing={3} sx={{ minWidth: 0 }}>
          <MembersCard groupId={groupId} groupName={groupName} members={content.members} />
          {content.requests && <JoinRequestsCard groupId={groupId} requests={content.requests} />}
        </Stack>
      </Box>
    </GroupEventsProvider>
  )
}
