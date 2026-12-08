'use client'

import { useState, useTransition } from 'react'
import {
  Avatar,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { visuallyHidden } from '@mui/utils'
import { removeMember } from '../../app/groups/actions'
import { colors } from '../../theme'
import type { GroupMember } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import LockedNote from './LockedNote'
import { panelHeadingSx, panelSx } from './styles'

/** How many avatars the card shows before See all. */
const PREVIEW_COUNT = 12
/** Gray circles non-members see. Always the same number, so it says nothing about the real list. */
const LOCKED_AVATARS = ['a', 'b', 'c', 'd', 'e', 'f']

/** Avatar colors, taken in turn so neighbors differ. Each pair passes 4.5:1 contrast. */
const AVATAR_COLORS = [
  { bgcolor: colors.navy, color: '#fff' },
  { bgcolor: colors.gold, color: colors.navyDarker },
  { bgcolor: '#dfe6ee', color: colors.navy },
  { bgcolor: '#f6ecd6', color: '#6b4d0c' },
] as const

function MemberAvatar({ member, index }: { member: GroupMember; index: number }) {
  return (
    <Avatar
      aria-hidden="true"
      src={member.imageUrl ?? undefined}
      alt=""
      sx={{ ...AVATAR_COLORS[index % AVATAR_COLORS.length], width: 40, height: 40, fontSize: '0.82rem', fontWeight: 700 }}
    >
      {member.initials}
    </Avatar>
  )
}

/** "Owner", "You", both, or nothing, under a name in the full Members list. */
function memberNote(member: GroupMember) {
  return [member.isOwner && 'Owner', member.isViewer && 'You'].filter(Boolean).join(' · ') || undefined
}

/**
 * Site Admins only: the confirmation before removing `member` from the Group. `member` stays set
 * after `open` turns false, so the dialog keeps its text while it fades out. The page refreshes
 * with the shorter Members list once the server saves.
 */
function RemoveMemberDialog({
  groupId,
  groupName,
  member,
  open,
  onClose,
}: {
  groupId: string
  groupName: string
  member: GroupMember | null
  open: boolean
  onClose: () => void
}) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string>()

  const close = () => {
    setError(undefined)
    onClose()
  }

  const confirm = () => {
    const memberId = member?.userId
    if (!memberId) return
    setError(undefined)
    startTransition(async () => {
      try {
        await removeMember(groupId, memberId)
        onClose()
      } catch {
        setError('Couldn’t remove this Member. They may have left already; refresh the page to check.')
      }
    })
  }

  return (
    <ConfirmDialog
      open={open}
      title="Remove Member?"
      confirmLabel={isPending ? 'Removing…' : 'Remove'}
      pending={isPending}
      error={error}
      onConfirm={confirm}
      onClose={close}
    >
      {member?.name} will no longer be a Member of {groupName} and will stop getting its Notifications. They
      can join again.
    </ConfirmDialog>
  )
}

/**
 * The Members card on the Group page. Members see the first avatars and See all, which opens the
 * whole list of display names. Non-members (`members` is null) see gray placeholders and a lock note.
 * Site Admins also get Remove next to each Member except the Owner (members with a `userId`).
 */
export default function MembersCard({
  groupId,
  groupName,
  members,
}: {
  groupId: string
  groupName: string
  members: GroupMember[] | null
}) {
  const [open, setOpen] = useState(false)
  const [removing, setRemoving] = useState<GroupMember | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <Stack component="section" aria-labelledby="members-heading" spacing={1.5} sx={panelSx}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minHeight: 44 }}>
        <Typography id="members-heading" component="h2" sx={{ ...panelHeadingSx, flexGrow: 1 }}>
          Members
        </Typography>
        {members && members.length > 0 && (
          <Button onClick={() => setOpen(true)} sx={{ minHeight: 44, px: 1.5 }}>
            See all
          </Button>
        )}
      </Stack>

      {members === null && (
        <>
          <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap' }} aria-hidden="true">
            {LOCKED_AVATARS.map((id) => (
              <Skeleton key={id} animation={false} variant="circular" width={40} height={40} />
            ))}
          </Stack>
          <LockedNote>Join to see who&rsquo;s in the Group</LockedNote>
        </>
      )}

      {members?.length === 0 && (
        <Typography sx={{ color: 'text.secondary', fontSize: '0.9rem' }}>No one has joined yet.</Typography>
      )}

      {members && members.length > 0 && (
        <Stack component="ul" direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap', listStyle: 'none', m: 0, p: 0 }}>
          {members.slice(0, PREVIEW_COUNT).map((member, index) => (
            <li key={member.key} title={member.name}>
              <MemberAvatar member={member} index={index} />
              <Typography component="span" sx={visuallyHidden}>
                {member.name}
              </Typography>
            </li>
          ))}
        </Stack>
      )}

      {members && (
        <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs" aria-labelledby="members-dialog-title">
          <DialogTitle id="members-dialog-title" sx={{ pr: 7 }}>
            Members of {groupName}
          </DialogTitle>
          <IconButton
            aria-label="Close"
            onClick={() => setOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8, width: 44, height: 44 }}
          >
            <CloseIcon />
          </IconButton>
          <DialogContent dividers sx={{ p: 0 }}>
            <List>
              {members.map((member, index) => (
                <ListItem
                  key={member.key}
                  secondaryAction={
                    member.userId && (
                      <Button
                        onClick={() => {
                          setRemoving(member)
                          setConfirmOpen(true)
                        }}
                        color="error"
                        aria-label={`Remove ${member.name}`}
                        sx={{ minHeight: 44 }}
                      >
                        Remove
                      </Button>
                    )
                  }
                >
                  <ListItemAvatar>
                    <MemberAvatar member={member} index={index} />
                  </ListItemAvatar>
                  <ListItemText primary={member.name} secondary={memberNote(member)} />
                </ListItem>
              ))}
            </List>
          </DialogContent>
        </Dialog>
      )}

      <RemoveMemberDialog
        groupId={groupId}
        groupName={groupName}
        member={removing}
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
      />
    </Stack>
  )
}
