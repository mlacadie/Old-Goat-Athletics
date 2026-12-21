'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Alert, Box, Button, Typography } from '@mui/material'
import { unsubscribeWithToken } from '../../app/unsubscribe/actions'
import { NOTIFICATIONS_PATH } from '../../data/profile'
import SettingsCard from './SettingsCard'

/**
 * Where the unsubscribe link in every email leads. Asks for one press rather than unsubscribing when
 * the page opens, because email apps open links by themselves to check them.
 */
export default function UnsubscribeCard({ token }: { token: string }) {
  const [result, setResult] = useState<'done' | 'failed' | null>(null)
  const [isSaving, startTransition] = useTransition()

  const handleUnsubscribe = () => {
    startTransition(async () => {
      try {
        await unsubscribeWithToken(token)
        setResult('done')
      } catch {
        setResult('failed')
      }
    })
  }

  return (
    <Box sx={{ width: '100%', maxWidth: 480 }}>
      {result === 'done' ? (
        <SettingsCard title="You’re unsubscribed">
          <Typography role="status" sx={{ mb: 2.5 }}>
            We won&rsquo;t email you about your Groups anymore. You&rsquo;re still a Member of them.
          </Typography>
          <Button component={Link} href={NOTIFICATIONS_PATH} variant="outlined">
            Notification settings
          </Button>
        </SettingsCard>
      ) : (
        <SettingsCard
          title="Unsubscribe"
          description="Stop all emails about your Groups. To mute just one Group, use your Notification settings instead."
        >
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
            <Button onClick={handleUnsubscribe} disabled={isSaving} variant="contained">
              Unsubscribe
            </Button>
            <Button component={Link} href={NOTIFICATIONS_PATH}>
              Notification settings
            </Button>
          </Box>
          {result === 'failed' && (
            <Alert severity="error" sx={{ mt: 2 }}>
              That didn&rsquo;t work. Try again, or turn off email in your Notification settings.
            </Alert>
          )}
        </SettingsCard>
      )}
    </Box>
  )
}
