import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Stack } from '@mui/material'
import DeleteAccountSection from '../../../components/account/DeleteAccountSection'
import SecuritySettings from '../../../components/account/SecuritySettings'
import { listOwnedGroups } from '../../../lib/groups'
import { getCurrentUserId } from '../../../lib/viewer'

export const metadata: Metadata = { title: 'Sign-in & security | Old Goat Athletics' }

export default async function Page() {
  const userId = await getCurrentUserId()
  if (!userId) redirect('/sign-in')

  return (
    <Stack spacing={3}>
      <SecuritySettings />
      <DeleteAccountSection ownedGroups={await listOwnedGroups(userId)} />
    </Stack>
  )
}
