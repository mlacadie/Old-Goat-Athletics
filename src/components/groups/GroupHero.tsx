import { Box, Container, Stack, Typography } from '@mui/material'
import { colors } from '../../theme'
import type { Group, PrivateGroupAccess } from '../../types/group'
import type { GroupRole } from '../../lib/viewer'
import AllGroupsLink from './AllGroupsLink'
import GroupActions from './GroupActions'

/** The name, place, and actions: the whole hero without a Group image, its left half with one. */
function HeroText({
  group,
  role,
  canEdit,
  access,
}: {
  group: Group
  role: GroupRole
  canEdit: boolean
  access?: PrivateGroupAccess
}) {
  const kicker = [
    group.sport,
    [group.city, group.state].filter(Boolean).join(', '),
    group.visibility === 'private' && 'Private',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Stack sx={{ justifyContent: 'space-between', gap: { xs: 4, md: 6 }, height: '100%' }}>
      <AllGroupsLink />
      <Stack spacing={1}>
        <Typography sx={{ color: colors.goldLight, fontSize: '1rem' }}>{kicker}</Typography>
        <Typography
          variant="h1"
          sx={{ fontSize: { xs: '3rem', sm: '4rem', md: '5.5rem' }, lineHeight: 0.95, overflowWrap: 'anywhere' }}
        >
          {group.name}
        </Typography>
        <Box sx={{ pt: 2 }}>
          <GroupActions
            groupId={group.id}
            role={role}
            canEdit={canEdit}
            joinable={group.status === 'approved'}
            access={access}
          />
        </Box>
      </Stack>
    </Stack>
  )
}

/**
 * The top of a Group page on navy: All Groups, then the sport, place, and whether it's private, the
 * Group's name, and what the viewer can do (see `GroupActions`). A Group with a Group image shows it
 * large on the right, nearly filling its half of the hero (above the text on phones); without one, the
 * text spans the whole hero.
 */
export default function GroupHero({
  group,
  role,
  canEdit,
  access,
}: {
  group: Group
  role: GroupRole
  canEdit: boolean
  /** Set on private Groups only. */
  access?: PrivateGroupAccess
}) {
  const text = <HeroText group={group} role={role} canEdit={canEdit} access={access} />

  if (!group.image) {
    return (
      <Box component="section" sx={{ bgcolor: colors.navyDarker, color: '#fff' }}>
        {/* The top padding clears the fixed Header. */}
        <Container maxWidth="lg" sx={{ pt: { xs: 12, md: 16 }, pb: { xs: 5, md: 6 } }}>
          {text}
        </Container>
      </Box>
    )
  }

  return (
    <Box
      component="section"
      sx={{
        bgcolor: colors.navyDarker,
        color: '#fff',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(0, 1fr)' },
        minHeight: { md: 520 },
      }}
    >
      <Box
        sx={{
          // Below md the image sits above the text and clears the Header; from md the text clears it too.
          pt: { xs: 3, md: 16 },
          pb: { xs: 5, md: 6 },
          px: 3,
          // Line the text up with the page's content column on wide screens. This column is half the
          // section, so 100% - 576px puts it 24px inside a centered 1200px Container, scrollbar or not.
          pl: { lg: 'max(24px, calc(100% - 576px))' },
        }}
      >
        {text}
      </Box>
      <Box
        sx={{
          order: { xs: -1, md: 0 },
          display: 'flex',
          pt: { xs: 12, md: 14 },
          pb: { xs: 0, md: 6 },
          px: 3,
          // Ends where the page's content column does, mirroring the text's left edge.
          pr: { lg: 'max(24px, calc(100% - 576px))' },
        }}
      >
        <Box sx={{ position: 'relative', flex: 1, minHeight: { xs: 240, sm: 340 }, borderRadius: '16px', overflow: 'hidden' }}>
          <Box
            component="img"
            src={group.image}
            alt=""
            // Out of the flow, so a tall image is cropped instead of stretching the hero.
            sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </Box>
      </Box>
    </Box>
  )
}
