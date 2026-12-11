'use client'

import { useState, useSyncExternalStore, useTransition } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import CloseIcon from '@mui/icons-material/Close'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import { approveRequest, declineRequest, resetInviteLink } from '../../app/groups/actions'
import { colors } from '../../theme'
import type { PendingJoinRequest, PrivateGroupRequests } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import { panelHeadingSx, panelSx } from './styles'

const subscribeToNothing = () => () => {}

/** The site's address in the browser, so the invite link shows in full. Empty on the server. */
function useSiteOrigin(): string {
  return useSyncExternalStore(subscribeToNothing, () => window.location.origin, () => '')
}

/** One pending request, with Approve and Decline. The page refreshes without it once the server saves. */
function RequestRow({ groupId, request }: { groupId: string; request: PendingJoinRequest }) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string>()

  const act = (action: typeof approveRequest) => {
    setError(undefined)
    startTransition(async () => {
      try {
        await action(groupId, request.userId)
      } catch {
        setError('Couldn’t save that. The request may have been withdrawn; refresh the page to check.')
      }
    })
  }

  return (
    <Stack component="li" spacing={1}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Avatar
          aria-hidden="true"
          src={request.imageUrl ?? undefined}
          alt=""
          sx={{ bgcolor: colors.navy, color: '#fff', width: 40, height: 40, fontSize: '0.82rem', fontWeight: 700 }}
        >
          {request.initials}
        </Avatar>
        <Typography sx={{ flexGrow: 1, fontWeight: 600, minWidth: 0, overflowWrap: 'anywhere' }}>{request.name}</Typography>
        <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
          {/* The span lets the tooltip work while the button is disabled. */}
          <Tooltip title="Approve">
            <span>
              <IconButton
                onClick={() => act(approveRequest)}
                disabled={isPending}
                aria-label={`Approve ${request.name}`}
                sx={{ width: 44, height: 44, color: '#1b7a3d' }}
              >
                <CheckIcon />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Decline">
            <span>
              <IconButton
                onClick={() => act(declineRequest)}
                disabled={isPending}
                aria-label={`Decline ${request.name}`}
                sx={{ width: 44, height: 44, color: '#b3261e' }}
              >
                <CloseIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
    </Stack>
  )
}

/** The invite link, with Copy and Reset. Anyone who opens it can join the Group. */
function InviteLink({ groupId, invitePath }: { groupId: string; invitePath: string }) {
  const origin = useSiteOrigin()
  const link = `${origin}${invitePath}`
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isResetting, startTransition] = useTransition()
  const [resetError, setResetError] = useState<string>()

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setCopyFailed(true)
    }
  }

  const closeConfirm = () => {
    setResetError(undefined)
    setConfirmOpen(false)
  }

  const reset = () => {
    setResetError(undefined)
    startTransition(async () => {
      try {
        await resetInviteLink(groupId)
        setConfirmOpen(false)
      } catch {
        setResetError('Couldn’t reset the link. Please try again.')
      }
    })
  }

  return (
    <Stack spacing={1.5}>
      <Box>
        <Typography component="h2" sx={panelHeadingSx}>
          Invite link
        </Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: '0.9rem', mt: 0.5 }}>
          Anyone who opens this link can join right away. Send it by text or email.
        </Typography>
      </Box>
      <TextField
        size="small"
        fullWidth
        value={link}
        slotProps={{
          htmlInput: { readOnly: true, 'aria-label': 'Invite link' },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <Button onClick={copy} startIcon={<ContentCopyIcon />} sx={{ minHeight: 40 }}>
                  Copy
                </Button>
              </InputAdornment>
            ),
          },
        }}
      />
      <Button onClick={() => setConfirmOpen(true)} sx={{ alignSelf: 'flex-start', minHeight: 44, color: colors.navy }}>
        Reset link
      </Button>
      <ConfirmDialog
        open={confirmOpen}
        title="Reset invite link?"
        confirmLabel={isResetting ? 'Resetting…' : 'Reset link'}
        pending={isResetting}
        error={resetError}
        onConfirm={reset}
        onClose={closeConfirm}
      >
        Links you&rsquo;ve already sent will stop working. Members who joined with them stay Members.
      </ConfirmDialog>
      <Snackbar open={copied} autoHideDuration={3000} onClose={() => setCopied(false)}>
        <Alert severity="success" variant="filled" onClose={() => setCopied(false)}>
          Invite link copied
        </Alert>
      </Snackbar>
      <Snackbar open={copyFailed} autoHideDuration={6000} onClose={() => setCopyFailed(false)}>
        <Alert severity="error" variant="filled" onClose={() => setCopyFailed(false)}>
          Couldn&rsquo;t copy. Select the link and copy it yourself.
        </Alert>
      </Snackbar>
    </Stack>
  )
}

/**
 * The Owner's (and Site Admins') card on a private Group's page, under Members: the invite link,
 * then pending Requests to join, each with Approve and Decline. Nobody else gets this data.
 */
export default function JoinRequestsCard({ groupId, requests }: { groupId: string; requests: PrivateGroupRequests }) {
  const { pending, invitePath } = requests

  return (
    <Stack component="section" aria-label="Invite link and requests to join" spacing={2} sx={panelSx}>
      <InviteLink groupId={groupId} invitePath={invitePath} />
      <Divider />
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minHeight: 44 }}>
        <Typography component="h2" sx={panelHeadingSx}>
          Requests to join
        </Typography>
        {pending.length > 0 && (
          <Chip label={pending.length} aria-label={`${pending.length} pending`} size="small" sx={{ bgcolor: colors.gold, color: colors.navyDarker, fontWeight: 700 }} />
        )}
      </Stack>
      {pending.length === 0 ? (
        <Typography sx={{ color: 'text.secondary', fontSize: '0.9rem' }}>No requests right now.</Typography>
      ) : (
        <Stack component="ul" spacing={2} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {pending.map((request) => (
            <RequestRow key={request.userId} groupId={groupId} request={request} />
          ))}
        </Stack>
      )}
    </Stack>
  )
}
