'use client'

import { useState, useTransition } from 'react'
import { useReverification } from '@clerk/nextjs'
import type { ExternalAccountResource, UserResource } from '@clerk/nextjs/types'
import { Alert, Box, Button, Stack, Typography } from '@mui/material'
import { clerkErrorMessage } from '../../lib/clerkErrors'
import { outlinedButtonSx, settingRowSx } from './styles'

/** Connecting or disconnecting Google sign-in on the Profile. Connecting leaves for Google and comes back here. */
export default function GoogleSettings({ user }: { user: UserResource }) {
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startTransition] = useTransition()
  const connectGoogle = useReverification((redirectUrl: string) =>
    user.createExternalAccount({ strategy: 'oauth_google', redirectUrl }),
  )
  const retryGoogle = useReverification((account: ExternalAccountResource, redirectUrl: string) =>
    account.reauthorize({ redirectUrl }),
  )
  const disconnectGoogle = useReverification((account: ExternalAccountResource) => account.destroy())

  const google = user.externalAccounts.find((account) => account.provider === 'google')
  const connected = google?.verification?.status === 'verified'

  const fail = (caught: unknown, fallback: string) => {
    const message = clerkErrorMessage(caught, fallback)
    if (message) setError(message)
  }

  const connect = () => {
    setError(null)
    startTransition(async () => {
      try {
        const redirectUrl = window.location.href
        // A connection started earlier but never finished is retried rather than added twice.
        const account = google ? await retryGoogle(google, redirectUrl) : await connectGoogle(redirectUrl)
        const googleUrl = account.verification?.externalVerificationRedirectURL
        if (!googleUrl) throw new Error('No Google sign-in link.')
        window.location.assign(googleUrl.href)
      } catch (caught) {
        fail(caught, 'Couldn’t connect Google. Please try again.')
      }
    })
  }

  const disconnect = () => {
    if (!google) return
    setError(null)
    startTransition(async () => {
      try {
        await disconnectGoogle(google)
        await user.reload()
      } catch (caught) {
        fail(caught, 'Couldn’t disconnect Google. Please try again.')
      }
    })
  }

  return (
    <Box sx={settingRowSx}>
      <Stack direction="row" useFlexGap spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1.5 }}>
        <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
          <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: 'text.secondary' }}>Google</Typography>
          <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
            {connected ? `Connected as ${google?.emailAddress}` : 'Not connected'}
          </Typography>
          {!connected && (
            <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>Sign in with your Google account.</Typography>
          )}
        </Box>
        {connected ? (
          <Button onClick={disconnect} disabled={isSaving} sx={{ color: 'text.secondary' }}>
            Disconnect
          </Button>
        ) : (
          <Button variant="outlined" onClick={connect} disabled={isSaving} sx={outlinedButtonSx}>
            Connect Google
          </Button>
        )}
      </Stack>
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
    </Box>
  )
}
