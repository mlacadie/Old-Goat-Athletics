'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { useReverification } from '@clerk/nextjs'
import type { UpdateUserPasswordParams, UserResource } from '@clerk/nextjs/types'
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material'
import { clerkErrorMessage } from '../../lib/clerkErrors'
import { outlinedButtonSx, settingRowSx } from './styles'

/** Setting or changing the User's password on the Profile. Users who sign in with a code or Google may have none yet. */
export default function PasswordSettings({ user }: { user: UserResource }) {
  const [editing, setEditing] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [isSaving, startTransition] = useTransition()
  const updatePassword = useReverification((params: UpdateUserPasswordParams) => user.updatePassword(params))

  const hasPassword = user.passwordEnabled
  const mismatch = confirmPassword !== '' && confirmPassword !== newPassword

  const reset = () => {
    setEditing(false)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setError(null)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mismatch) return
    setError(null)
    startTransition(async () => {
      try {
        await updatePassword({
          newPassword,
          currentPassword: hasPassword ? currentPassword : undefined,
          signOutOfOtherSessions: true,
        })
        reset()
        setNotice(`${hasPassword ? 'Password changed' : 'Password set'}. You were signed out on your other devices.`)
      } catch (caught) {
        const message = clerkErrorMessage(caught, 'Couldn’t save that password. Please try again.')
        if (message) setError(message)
      }
    })
  }

  return (
    <Box sx={settingRowSx}>
      <Stack direction="row" useFlexGap spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1.5 }}>
        <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
          <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: 'text.secondary' }}>Password</Typography>
          <Typography sx={{ fontWeight: 600 }}>{hasPassword ? '••••••••' : 'Not set'}</Typography>
          {!hasPassword && (
            <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
              You sign in with an email code or Google. Add a password if you&rsquo;d like one.
            </Typography>
          )}
        </Box>
        {!editing && (
          <Button
            variant="outlined"
            onClick={() => {
              setNotice(null)
              setEditing(true)
            }}
            sx={outlinedButtonSx}
          >
            {hasPassword ? 'Change' : 'Set password'}
          </Button>
        )}
      </Stack>

      {editing && (
        <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {hasPassword && (
            <TextField
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
          )}
          <TextField
            label="New password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
          />
          <TextField
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            error={mismatch}
            helperText={mismatch ? 'The passwords don’t match.' : undefined}
            required
          />
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button onClick={reset} disabled={isSaving} sx={{ color: 'text.secondary' }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isSaving || !newPassword || mismatch || (hasPassword && !currentPassword)}
            >
              Save password
            </Button>
          </Stack>
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      {notice && (
        <Alert severity="success" sx={{ mt: 2 }}>
          {notice}
        </Alert>
      )}
    </Box>
  )
}
