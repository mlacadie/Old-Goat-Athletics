'use client'

import { useState, useTransition } from 'react'
import { Button, Stack, Typography } from '@mui/material'
import { approveGroupAsAdmin, rejectGroupAsAdmin } from '../../app/admin/actions'
import ConfirmDialog from '../common/ConfirmDialog'

const buttonSx = { minHeight: 44, minWidth: 0, px: 2 }

interface Props {
  groupId: string
  groupName: string
  /** Pending Groups can be approved or rejected; rejected ones can only be approved. */
  canReject: boolean
}

/**
 * Site Admins' Group Approval controls, on the Admin page and on a waiting Group's page: Approve
 * right away, or Reject after asking. The page refreshes with the new status once the server saves.
 */
export default function GroupApprovalButtons({ groupId, groupName, canReject }: Props) {
  const [isApproving, startApproving] = useTransition()
  const [isRejecting, startRejecting] = useTransition()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState<string>()
  const [rejectError, setRejectError] = useState<string>()
  const busy = isApproving || isRejecting

  const approve = () => {
    setError(undefined)
    startApproving(async () => {
      try {
        await approveGroupAsAdmin(groupId)
      } catch {
        setError('Couldn’t approve this Group. Refresh the page to see where it stands.')
      }
    })
  }

  const reject = () => {
    setRejectError(undefined)
    startRejecting(async () => {
      try {
        await rejectGroupAsAdmin(groupId)
        setConfirmOpen(false)
      } catch {
        setRejectError('Couldn’t reject this Group. It may have been handled already; refresh the page to check.')
      }
    })
  }

  return (
    <Stack spacing={0.75} sx={{ alignItems: 'flex-end' }}>
      <Stack direction="row" spacing={1}>
        <Button
          variant="contained"
          onClick={approve}
          disabled={busy}
          aria-label={`Approve ${groupName}`}
          sx={buttonSx}
        >
          {isApproving ? 'Approving…' : 'Approve'}
        </Button>
        {canReject && (
          <Button
            variant="outlined"
            color="error"
            onClick={() => setConfirmOpen(true)}
            disabled={busy}
            aria-label={`Reject ${groupName}`}
            sx={buttonSx}
          >
            Reject
          </Button>
        )}
      </Stack>
      {error && (
        <Typography role="alert" sx={{ color: 'error.main', fontSize: '0.85rem' }}>
          {error}
        </Typography>
      )}
      {canReject && (
        <ConfirmDialog
          open={confirmOpen}
          title="Reject Group?"
          confirmLabel={isRejecting ? 'Rejecting…' : 'Reject Group'}
          pending={isRejecting}
          error={rejectError}
          onConfirm={reject}
          onClose={() => {
            setRejectError(undefined)
            setConfirmOpen(false)
          }}
        >
          {groupName} won&rsquo;t be listed on the Groups page. Its Owner will see that it wasn&rsquo;t approved, and
          you can still approve it later from its Group page.
        </ConfirmDialog>
      )}
    </Stack>
  )
}
