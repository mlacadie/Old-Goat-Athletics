'use client'

import Link from 'next/link'
import { Box, Button, Chip, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { colors } from '../../theme'
import { DEFAULT_GROUP_IMAGE, editGroupPath, groupPath } from '../../data/groups'
import type { GroupListing } from '../../types/group'
import JoinButton, { type JoinStatus } from './JoinButton'
import MemberChip from './MemberChip'
import YourGroupChip from './YourGroupChip'
import { cardActionButtonSx as actionButtonSx } from './styles'

/**
 * One Group's tile on the Groups page. The viewer's own Groups are marked and get Edit Group
 * instead of Join; Groups they joined are marked Member and get Leave. Private Groups are marked
 * Private, and for non-members their Join (or Requested, once asked) just opens the Group page,
 * where they request to join. Site Admins also get
 * an Edit Group icon on Groups they don't own.
 */
export default function GroupCard({ group, signedIn }: { group: GroupListing; signedIn: boolean }) {
  const location = [group.city, group.state].filter(Boolean).join(', ')
  let joinStatus: JoinStatus = 'visitor'
  if (group.isMember) joinStatus = 'member'
  else if (signedIn) joinStatus = 'user'
  const isPrivate = group.visibility === 'private'

  return (
    <Paper
      component="article"
      elevation={0}
      sx={{
        borderRadius: 3.5,
        border: `1px solid ${colors.grayLight}`,
        overflow: 'hidden',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform 0.25s ease, box-shadow 0.25s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 16px 32px rgba(0,50,100,0.1)',
        },
      }}
    >
      <Box
        sx={{
          height: 180,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: '#eef1f5',
          borderBottom: `1px solid ${colors.grayLight}`,
        }}
      >
        {group.image ? (
          <Box
            component="img"
            src={group.image}
            alt=""
            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <Box
            component="img"
            src={DEFAULT_GROUP_IMAGE}
            alt=""
            sx={{ height: 120, width: 'auto', objectFit: 'contain' }}
          />
        )}
      </Box>

      <Stack spacing={1} sx={{ p: 3, pt: 2.75, flexGrow: 1 }}>
        {/* One line of chips, so a Group with several chips isn't a taller card. */}
        <Stack direction="row" useFlexGap spacing={1} sx={{ alignItems: 'center', flexWrap: 'nowrap', overflow: 'hidden' }}>
          <Chip
            label={group.sport}
            size="small"
            sx={{ bgcolor: 'rgba(0,50,100,0.1)', color: colors.navy, fontWeight: 700 }}
          />
          {group.isOwner && <YourGroupChip tone="light" />}
          {group.isMember && <MemberChip tone="light" />}
          {isPrivate && (
            <Chip
              icon={<LockOutlinedIcon />}
              label="Private"
              size="small"
              variant="outlined"
              sx={{ color: colors.navy, borderColor: colors.navy, fontWeight: 700, '& .MuiChip-icon': { color: colors.navy } }}
            />
          )}
        </Stack>
        <Typography variant="h5" component="h2" noWrap title={group.name} sx={{ color: colors.navyDarker, fontSize: '1.25rem' }}>
          {group.name}
        </Typography>
        {/* The location row keeps its space even when empty, so every card is the same height. */}
        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'text.secondary', minHeight: 24 }}>
          {location && (
            <>
              <LocationOnIcon fontSize="small" />
              <Typography noWrap sx={{ fontSize: '0.9rem' }}>{location}</Typography>
            </>
          )}
        </Stack>
        {/* Long descriptions are cut to a few lines so every card in a row stays the same size. */}
        <Box sx={{ flexGrow: 1 }}>
          <Typography
            sx={{
              color: 'text.secondary',
              fontSize: '0.95rem',
              lineHeight: 1.65,
              // Always take up the full 3 lines, so short descriptions don't make a shorter card.
              minHeight: `${3 * 1.65}em`,
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: 3,
              overflow: 'hidden',
            }}
          >
            {group.description}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.25} sx={{ pt: 1.5 }}>
          <Button
            component={Link}
            href={groupPath(group.id)}
            variant="outlined"
            sx={{ ...actionButtonSx, color: colors.navy, borderColor: colors.navy }}
          >
            View Group
          </Button>
          {group.isOwner ? (
            <Button component={Link} href={editGroupPath(group.id)} variant="contained" sx={actionButtonSx}>
              Edit Group
            </Button>
          ) : isPrivate && !group.isMember ? (
            // Private Groups are joined from their page (request or invite), so this just opens it.
            <Button component={Link} href={groupPath(group.id)} variant="contained" sx={actionButtonSx}>
              {group.hasRequested ? 'Requested' : 'Join'}
            </Button>
          ) : (
            <JoinButton groupId={group.id} status={joinStatus} tone="card" isPrivate={isPrivate} />
          )}
          {group.canEdit && !group.isOwner && (
            <Tooltip title="Edit Group">
              <IconButton
                component={Link}
                href={editGroupPath(group.id)}
                aria-label={`Edit ${group.name}`}
                sx={{ flexShrink: 0, width: 44, height: 44, color: colors.navy, border: `1px solid ${colors.navy}` }}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Stack>
    </Paper>
  )
}
