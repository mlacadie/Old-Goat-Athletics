import { Box, Chip, Container, Stack, Typography } from '@mui/material'
import { colors } from '../../theme'
import type { Group, GroupPhoto, MembersOnlyContent, PrivateGroupAccess } from '../../types/group'
import type { DateKey, TimeOfDay } from '../../lib/calendar'
import type { GroupRole } from '../../lib/viewer'
import AboutDrawer from './AboutDrawer'
import ApprovalNotice from './ApprovalNotice'
import GroupGallery from './GroupGallery'
import GroupHero from './GroupHero'
import { GroupMembershipProvider } from './GroupMembership'
import GroupLinks from './GroupLinks'
import { GroupJoinRequestProvider } from './JoinRequestButton'
import MembersOnlySection from './MembersOnlySection'
import PrivateGroupLock from './PrivateGroupLock'
import { bodyTextColor } from './styles'

interface Props {
  group: Group
  /** The Group gallery, which everyone sees. */
  photos: GroupPhoto[]
  role: GroupRole
  /** The viewer is the Owner or a Site Admin, so the hero offers Edit Group. */
  canEdit: boolean
  /** The viewer is the Owner or a Site Admin, so can post, edit, and delete Announcements. */
  canManageAnnouncements: boolean
  /** The viewer is the Owner or a Site Admin, so can add, edit, cancel, and delete Events. */
  canManageEvents: boolean
  /** The viewer is the Owner, so can add and reorder photos in the Group gallery. */
  canArrangePhotos: boolean
  /** The viewer is the Owner or a Site Admin, so can remove photos from the Group gallery. */
  canRemovePhotos: boolean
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
 * One Group's page: its public info (the Group gallery under the links) for everyone, then the members-only area
 * (locked for non-members). On a private Group, non-members get the private Group lock in its place instead.
 * While the Group waits for approval (or was rejected), its Owner and Site Admins, the only people
 * who can see it, get a notice under the hero.
 */
export default function GroupPage({
  group,
  photos,
  role,
  canEdit,
  canManageAnnouncements,
  canManageEvents,
  canArrangePhotos,
  canRemovePhotos,
  siteAdmin,
  membersOnly,
  access,
  today,
  nowTime,
}: Props) {
  const links = group.links ?? []
  // The Group gallery (the Group image first) shows to everyone once it has a photo; before that, only to the Owner, to add some.
  const showGallery = photos.length > 0 || group.image !== undefined || canArrangePhotos

  return (
    <GroupMembershipProvider groupId={group.id} initiallyMember={role === 'member'}>
      <GroupJoinRequestProvider groupId={group.id} initiallyRequested={access?.requested ?? false}>
        <GroupHero group={group} role={role} canEdit={canEdit} access={access} />
        {group.status !== 'approved' && (
          <ApprovalNotice groupId={group.id} groupName={group.name} status={group.status} siteAdmin={siteAdmin} />
        )}
        <AboutDrawer groupName={group.name}>
          <Container
            maxWidth="lg"
            sx={{
              pt: { xs: 4, md: 5 },
              pb: { xs: 1, md: 2 },
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 2fr) minmax(0, 1fr)' },
              gap: { xs: 4, md: 8 },
              alignItems: 'start',
            }}
          >
            <Stack spacing={2} sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: { xs: '1rem', md: '1.125rem' }, lineHeight: 1.7, color: bodyTextColor, whiteSpace: 'pre-line' }}>
                {group.description}
              </Typography>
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
            </Stack>
            {(links.length > 0 || showGallery) && (
              <Stack spacing={3} sx={{ minWidth: 0 }}>
                {links.length > 0 && <GroupLinks links={links} />}
                {showGallery && (
                  <GroupGallery
                    groupId={group.id}
                    groupName={group.name}
                    groupImage={group.image}
                    photos={photos}
                    canArrange={canArrangePhotos}
                    canRemove={canRemovePhotos}
                  />
                )}
              </Stack>
            )}
          </Container>
        </AboutDrawer>
        <Box sx={{ bgcolor: colors.bone }}>
          <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 6 }, pb: { xs: 8, md: 12 } }}>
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
