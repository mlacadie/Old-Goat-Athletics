'use client'

import { useUser } from '@clerk/nextjs'
import { Box, Skeleton } from '@mui/material'
import EmailSettings from './EmailSettings'
import GoogleSettings from './GoogleSettings'
import PasswordSettings from './PasswordSettings'
import SettingsCard from './SettingsCard'

/** The Sign-in & security section of the Profile: email, password, and Google. */
export default function SecuritySettings() {
  const { user } = useUser()

  return (
    <SettingsCard title="Sign-in & security" description="How you sign in to Old Goat Athletics.">
      {user ? (
        <Box>
          <EmailSettings user={user} />
          <PasswordSettings user={user} />
          <GoogleSettings user={user} />
        </Box>
      ) : (
        <Skeleton variant="rounded" height={240} />
      )}
    </SettingsCard>
  )
}
