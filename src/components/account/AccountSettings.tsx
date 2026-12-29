'use client'

import { useState, useTransition, type ChangeEvent, type FormEvent } from 'react'
import { useUser } from '@clerk/nextjs'
import type { UserResource } from '@clerk/nextjs/types'
import { Alert, Box, Button, Skeleton, Stack, TextField } from '@mui/material'
import { syncMyAccount } from '../../app/profile/actions'
import { clerkErrorMessage } from '../../lib/clerkErrors'
import SettingsCard from './SettingsCard'
import { outlinedButtonSx } from './styles'
import UserAvatar from './UserAvatar'

/** Clerk takes photos up to 10 MB. */
const MAX_PHOTO_BYTES = 10 * 1024 * 1024

function ProfilePhoto({ user }: { user: UserResource }) {
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startTransition] = useTransition()

  const save = (file: File | null) => {
    setError(null)
    startTransition(async () => {
      try {
        await user.setProfileImage({ file })
      } catch (caught) {
        setError(clerkErrorMessage(caught, 'Couldn’t update your photo. Please try again.'))
        return
      }
      // The photo is saved in Clerk. If refreshing or copying it fails, the next page load and
      // the webhook catch up, so neither is reported as a failed save.
      await user.reload().catch(() => undefined)
      await syncMyAccount().catch(() => undefined)
    })
  }

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file (JPG, PNG, GIF, or WebP).')
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError('That photo is over 10 MB. Choose a smaller one.')
      return
    }
    save(file)
  }

  return (
    <Box sx={{ mb: 3 }}>
      <Stack direction="row" useFlexGap spacing={2.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 2 }}>
        <UserAvatar size={80} />
        <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
          <Button component="label" variant="outlined" disabled={isSaving} sx={outlinedButtonSx}>
            {user.hasImage ? 'Change photo' : 'Upload photo'}
            <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" hidden onChange={handleFile} />
          </Button>
          {user.hasImage && (
            <Button onClick={() => save(null)} disabled={isSaving} sx={{ color: 'text.secondary' }}>
              Remove
            </Button>
          )}
        </Stack>
      </Stack>
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
    </Box>
  )
}

function NameForm({ user }: { user: UserResource }) {
  const [firstName, setFirstName] = useState(user.firstName ?? '')
  const [lastName, setLastName] = useState(user.lastName ?? '')
  const [status, setStatus] = useState<{ severity: 'success' | 'error'; message: string } | null>(null)
  const [isSaving, startTransition] = useTransition()
  const unchanged = firstName.trim() === (user.firstName ?? '') && lastName.trim() === (user.lastName ?? '')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setStatus(null)
    startTransition(async () => {
      try {
        await user.update({ firstName: firstName.trim(), lastName: lastName.trim() })
      } catch (caught) {
        const message = clerkErrorMessage(caught, 'Couldn’t save your name. Please try again.')
        if (message) setStatus({ severity: 'error', message })
        return
      }
      // The name is saved in Clerk; if this copy fails, the webhook catches the row up.
      await syncMyAccount().catch(() => undefined)
      setStatus({ severity: 'success', message: 'Saved.' })
    })
  }

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
        <TextField
          label="First name"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          autoComplete="given-name"
        />
        <TextField
          label="Last name"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
          autoComplete="family-name"
        />
      </Box>
      <Stack direction="row" spacing={2} sx={{ mt: 2.5, alignItems: 'center', justifyContent: 'flex-end' }}>
        {status && (
          <Alert severity={status.severity} sx={{ flex: 1, py: 0 }}>
            {status.message}
          </Alert>
        )}
        <Button type="submit" variant="contained" disabled={isSaving || unchanged}>
          Save changes
        </Button>
      </Stack>
    </Box>
  )
}

/** The Account section of the Profile: the User's photo and name. */
export default function AccountSettings() {
  const { user } = useUser()

  return (
    <SettingsCard title="Account" description="Members see your photo and name, never your email. With no name, you show as “Old Goat”.">
      {user ? (
        <>
          <ProfilePhoto user={user} />
          <NameForm key={user.id} user={user} />
        </>
      ) : (
        <Skeleton variant="rounded" height={200} />
      )}
    </SettingsCard>
  )
}
