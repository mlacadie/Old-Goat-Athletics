'use client'

import type { ReactNode } from 'react'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'

interface Props {
  open: boolean
  title: string
  /** What will happen, in a sentence or two. */
  children: ReactNode
  /** The button that closes without doing anything. "Cancel" unless that could be mistaken for the action (e.g. cancelling an Event). */
  dismissLabel?: string
  /** The confirm button's label, e.g. "Delete Group". */
  confirmLabel: string
  /** The action is saving: both buttons are disabled and the dialog can't be closed. */
  pending: boolean
  /** Shown above the buttons when the action failed. */
  error?: string
  onConfirm: () => void
  onClose: () => void
}

/** Asks before something that can't be undone with one click, like deleting a Group or removing a Member. */
export default function ConfirmDialog({
  open,
  title,
  children,
  dismissLabel = 'Cancel',
  confirmLabel,
  pending,
  error,
  onConfirm,
  onClose,
}: Props) {
  const close = () => {
    if (!pending) onClose()
  }

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs" aria-labelledby="confirm-dialog-title">
      <DialogTitle id="confirm-dialog-title">{title}</DialogTitle>
      <DialogContent>
        <DialogContentText component="div">{children}</DialogContentText>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={close} disabled={pending} sx={{ minHeight: 44 }}>
          {dismissLabel}
        </Button>
        <Button onClick={onConfirm} disabled={pending} variant="contained" color="error" sx={{ minHeight: 44 }}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
