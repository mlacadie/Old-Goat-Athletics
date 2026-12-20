'use client'

import { useState, useTransition } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { removeMember } from '../../app/groups/actions'
import type { GroupMember } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import PersonAvatar from './PersonAvatar'
import { hairline, panelHeadingSx, panelSx } from './styles'

/** How many names the card shows before See all. */
const PREVIEW_COUNT = 10

/** "Owner", "You", both, or nothing, next to a name. */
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
 * The Members card on the Group page: how many Members there are, the first display names in two columns, the Owner and the
 * viewer marked, and See all, which opens the whole list. Only Members, the Owner, and Site Admins see
 * it. Site Admins also get Remove next to each Member except the Owner (members with a `userId`).
 */
export default function MembersCard({
  groupId,
  groupName,
  members,
}: {
  groupId: string
  groupName: string
  members: GroupMember[]
}) {
  const [open, setOpen] = useState(false)
  const [removing, setRemoving] = useState<GroupMember | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)

  return (
    <Stack component="section" aria-labelledby="members-heading" spacing={1} sx={panelSx}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minHeight: 44 }}>
        <Typography id="members-heading" component="h2" sx={{ ...panelHeadingSx, flexGrow: 1 }}>
          Members
          {members.length > 0 && (
            <Box component="span" sx={{ ml: 1, color: 'text.secondary' }}>
              {members.length}
            </Box>
          )}
        </Typography>
        {members.length > 0 && (
          <Button onClick={() => setOpen(true)} sx={{ minHeight: 44, px: 1.5, borderRadius: '8px' }}>
            See all
          </Button>
        )}
      </Stack>

      {members.length === 0 && (
        <Typography sx={{ color: 'text.secondary', fontSize: '0.9rem' }}>No one has joined yet.</Typography>
      )}

      {members.length > 0 && (
        <Box
          component="ul"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            columnGap: 2,
            listStyle: 'none',
            m: 0,
            p: 0,
          }}
        >
          {members.slice(0, PREVIEW_COUNT).map((member, index) => {
            const note = memberNote(member)
            return (
              <Stack
                component="li"
                key={member.key}
                direction="row"
                spacing={1.25}
                sx={{ alignItems: 'center', minHeight: 44, borderBottom: hairline, minWidth: 0 }}
              >
                <PersonAvatar imageUrl={member.imageUrl} initials={member.initials} index={index} size={28} />
                <Typography noWrap sx={{ fontSize: '0.9rem', minWidth: 0 }}>
                  {member.name}
                  {note && (
                    <Box component="span" sx={{ color: 'text.secondary' }}>
                      {' · '}
                      {note}
                    </Box>
                  )}
                </Typography>
              </Stack>
            )
          })}
        </Box>
      )}

      {members.length > 0 && (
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
                    <PersonAvatar imageUrl={member.imageUrl} initials={member.initials} index={index} />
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
