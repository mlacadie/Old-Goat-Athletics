'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Alert, Button, Snackbar } from '@mui/material'
import { signInPath } from '../../data/navLinks'
import { acceptGroupInvite } from '../../app/groups/actions'
import { groupPath, invitePath } from '../../data/groups'
import { heroButtonSx, promptButtonSx } from './styles'

const LOOKS = { hero: heroButtonSx, prompt: promptButtonSx } as const

/**
 * Accept invite, for someone who opened a private Group's invite link (`invite` is its token).
 * Accepting makes them a Member; the page then refreshes without the token in its address.
 * Visitors sign in first and come back to the same link.
 */
export default function AcceptInviteButton({
  groupId,
  invite,
  signedIn,
  tone,
}: {
  groupId: string
  invite: string
  signedIn: boolean
  tone: keyof typeof LOOKS
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [failed, setFailed] = useState(false)

  if (!signedIn) {
    return (
      <Button
        component={Link}
        href={signInPath(invitePath(groupId, invite))}
        variant="contained"
        sx={LOOKS[tone]}
      >
        Sign in to accept
      </Button>
    )
  }

  const accept = () => {
    setFailed(false)
    startTransition(async () => {
      try {
        await acceptGroupInvite(groupId, invite)
        router.replace(groupPath(groupId))
      } catch {
        setFailed(true)
      }
    })
  }

  return (
    <>
      <Button variant="contained" onClick={accept} disabled={isPending} sx={LOOKS[tone]}>
        {isPending ? 'Joining…' : 'Accept invite'}
      </Button>
      <Snackbar open={failed} autoHideDuration={6000} onClose={() => setFailed(false)}>
        <Alert severity="error" variant="filled" onClose={() => setFailed(false)}>
          Couldn&rsquo;t accept the invite. The link may no longer work.
        </Alert>
      </Snackbar>
    </>
  )
}
