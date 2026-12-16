import { Box, Chip, Container, Stack, Typography } from '@mui/material'
import { colors } from '../../theme'
import type { Group, MembersOnlyContent, PrivateGroupAccess } from '../../types/group'
import type { DateKey, TimeOfDay } from '../../lib/calendar'
import type { GroupRole } from '../../lib/viewer'
import ApprovalNotice from './ApprovalNotice'
import GroupHero from './GroupHero'
import { GroupMembershipProvider } from './GroupMembership'
import GroupLinks from './GroupLinks'
import { GroupJoinRequestProvider } from './JoinRequestButton'
import MembersOnlySection from './MembersOnlySection'
import PrivateGroupLock from './PrivateGroupLock'

interface Props {
  group: Group
  role: GroupRole
  /** The viewer is the Owner or a Site Admin, so the hero offers Edit Group. */
  canEdit: boolean
  /** The viewer is the Owner or a Site Admin, so can post, edit, and delete Announcements. */
  canManageAnnouncements: boolean
  /** The viewer is the Owner or a Site Admin, so can add, edit, cancel, and delete Events. */
  canManageEvents: boolean
  /** Site Admins can approve or reject a Group waiting for approval right from its page. */
  siteAdmin: boolean
  /** Null unless the viewer is a Member, the Owner, or a Site Admin. */
  membersOnly: MembersOnlyContent | null
  /** Set on private Groups only: how a viewer who isn't a Member can get in. */
  access?: PrivateGroupAccess
  /** Today and the time of day on the server, in US Eastern time. */
  today: DateKey
  nowTime: TimeOfDay
}

/**
 * One Group's page: its public info for everyone, then the members-only area (locked for
 * non-members). On a private Group, non-members get the private Group lock in its place instead.
 * While the Group waits for approval (or was rejected), its Owner and Site Admins, the only people
 * who can see it, get a notice under the hero.
 */
export default function GroupPage({
  group,
  role,
  canEdit,
  canManageAnnouncements,
  canManageEvents,
  siteAdmin,
  membersOnly,
  access,
  today,
  nowTime,
}: Props) {
  const links = group.links ?? []

  return (
    <GroupMembershipProvider groupId={group.id} initiallyMember={role === 'member'}>
      <GroupJoinRequestProvider groupId={group.id} initiallyRequested={access?.requested ?? false}>
        <GroupHero group={group} role={role} canEdit={canEdit} access={access} />
        {group.status !== 'approved' && (
          <ApprovalNotice groupId={group.id} groupName={group.name} status={group.status} siteAdmin={siteAdmin} />
        )}
        <Box component="section" aria-label={`About ${group.name}`} sx={{ bgcolor: colors.bone }}>
          <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={{ xs: 4, md: 6 }}
              sx={{ alignItems: 'flex-start', pb: { xs: 4, md: 5 }, borderBottom: `1px solid ${colors.grayLight}` }}
            >
              <Stack spacing={2.5} sx={{ flex: { md: '2 1 520px' }, minWidth: 0 }}>
                {group.tags.length > 0 && (
                  <Stack component="ul" direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap', listStyle: 'none', m: 0, p: 0 }}>
                    {group.tags.map((tag) => (
                      <li key={tag}>
                        <Chip
                          label={tag}
                          size="small"
                          sx={{ bgcolor: 'rgba(0,50,100,0.1)', color: colors.navy, fontWeight: 600 }}
                        />
                      </li>
                    ))}
                  </Stack>
                )}
                <Typography sx={{ fontSize: { xs: '1rem', md: '1.08rem' }, lineHeight: 1.7, color: '#2b3442' }}>
                  {group.description}
                </Typography>
              </Stack>
              {links.length > 0 && <GroupLinks links={links} />}
            </Stack>
            {access && membersOnly === null ? (
              <PrivateGroupLock groupId={group.id} groupName={group.name} signedIn={role !== 'visitor'} access={access} />
            ) : (
              <MembersOnlySection
                groupId={group.id}
                groupName={group.name}
                role={role}
                canManageAnnouncements={canManageAnnouncements}
                canManageEvents={canManageEvents}
                content={membersOnly}
                today={today}
                nowTime={nowTime}
              />
            )}
          </Container>
        </Box>
      </GroupJoinRequestProvider>
    </GroupMembershipProvider>
  )
}
