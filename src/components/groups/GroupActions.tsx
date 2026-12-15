'use client'

import Link from 'next/link'
import { Button, Stack } from '@mui/material'
import EditIcon from '@mui/icons-material/Edit'
import { editGroupPath } from '../../data/groups'
import type { GroupRole } from '../../lib/viewer'
import type { PrivateGroupAccess } from '../../types/group'
import JoinButton from './JoinButton'
import PrivateJoinButton from './PrivateJoinButton'
import YourGroupChip from './YourGroupChip'
import { heroButtonSx, heroOutlinedButtonSx } from './styles'

/**
 * Join (or a Member badge and Leave) for public Groups and for a private Group's Members. Everyone
 * else on a private Group (`access` set) gets Request to join, or Accept invite from an invite link.
 */
function JoinControl({
  groupId,
  role,
  access,
}: {
  groupId: string
  role: Exclude<GroupRole, 'owner'>
  access?: PrivateGroupAccess
}) {
  if (access && role !== 'member') {
    return <PrivateJoinButton groupId={groupId} signedIn={role === 'user'} access={access} tone="hero" />
  }
  return <JoinButton groupId={groupId} status={role} tone="hero" isPrivate={access !== undefined} />
}

/**
 * What the Group page's hero offers the viewer: Your Group and Edit Group for the Owner, a Member
 * badge and Leave for Members, Join (or, on a private Group, Request to join) for everyone else
 * (Visitors sign in first). Site Admins who don't own the Group get the same plus Edit Group
 * (`canEdit`). `access` is set only on private Groups. Nobody can join a Group waiting for approval
 * (`joinable` false), so a Site Admin looking at one just gets Edit Group.
 *
 * A client component on purpose: MUI's Chip only draws an `icon` it can see as a React element, and
 * an icon passed down from a server component arrives as a lazy reference, so the Chip drops it.
 */
export default function GroupActions({
  groupId,
  role,
  canEdit,
  joinable,
  access,
}: {
  groupId: string
  role: GroupRole
  canEdit: boolean
  /** The Group is approved, so Users can join it (see Group Approval). */
  joinable: boolean
  access?: PrivateGroupAccess
}) {
  if (role === 'owner') {
    return (
      <Stack direction="row" spacing={1.5} sx={{ flexShrink: 0, alignItems: 'center' }}>
        <YourGroupChip tone="dark" />
        <Button
          component={Link}
          href={editGroupPath(groupId)}
          variant="contained"
          startIcon={<EditIcon />}
          sx={heroButtonSx}
        >
          Edit Group
        </Button>
      </Stack>
    )
  }
  if (canEdit) {
    return (
      <Stack direction="row" useFlexGap spacing={1.5} sx={{ flexShrink: 0, alignItems: 'center', flexWrap: 'wrap' }}>
        {joinable && <JoinControl groupId={groupId} role={role} access={access} />}
        <Button
          component={Link}
          href={editGroupPath(groupId)}
          variant="outlined"
          startIcon={<EditIcon />}
          sx={heroOutlinedButtonSx}
        >
          Edit Group
        </Button>
      </Stack>
    )
  }
  return <JoinControl groupId={groupId} role={role} access={access} />
}
