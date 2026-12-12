'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Alert, Button, Snackbar } from '@mui/material'
import { signInPath } from '../../data/navLinks'
import {
  JoinRequestContext,
  useJoinRequestToggle,
  useSharedJoinRequest,
  type JoinRequest,
  type JoinRequestNoticeKind,
  type JoinRequestWithNotice,
} from './useJoinRequest'
import { heroButtonSx, heroOutlinedButtonSx, promptButtonSx } from './styles'

type Tone = 'hero' | 'prompt'

/** How the button looks on the Group page's hero and the private Group lock. */
const LOOKS = {
  hero: {
    request: { variant: 'contained', sx: heroButtonSx },
    requested: { variant: 'outlined', sx: heroOutlinedButtonSx },
  },
  prompt: {
    request: { variant: 'contained', sx: promptButtonSx },
    requested: { variant: 'outlined', sx: promptButtonSx },
  },
} as const

const NOTICES: Record<JoinRequestNoticeKind, { severity: 'success' | 'error'; text: string }> = {
  sent: { severity: 'success', text: 'Request sent' },
  canceled: { severity: 'success', text: 'Request canceled' },
  sendFailed: { severity: 'error', text: 'Couldn’t send your request. Please try again.' },
  cancelFailed: { severity: 'error', text: 'Couldn’t cancel your request. Please try again.' },
}

/** The small message after sending or withdrawing a Request to join. */
function JoinRequestNotice({ notice, showNotice, dismissNotice }: Pick<JoinRequestWithNotice, 'notice' | 'showNotice' | 'dismissNotice'>) {
  const { severity, text } = NOTICES[notice]
  return (
    <Snackbar open={showNotice} autoHideDuration={severity === 'success' ? 3000 : 6000} onClose={dismissNotice}>
      <Alert severity={severity} variant="filled" onClose={dismissNotice}>
        {text}
      </Alert>
    </Snackbar>
  )
}

/** Gives every Request to join button inside it one shared request for the Group, with one message. */
export function GroupJoinRequestProvider({
  groupId,
  initiallyRequested,
  children,
}: {
  groupId: string
  initiallyRequested: boolean
  children: ReactNode
}) {
  const { notice, showNotice, dismissNotice, ...request } = useJoinRequestToggle(groupId, initiallyRequested)
  return (
    <JoinRequestContext value={request}>
      {children}
      <JoinRequestNotice notice={notice} showNotice={showNotice} dismissNotice={dismissNotice} />
    </JoinRequestContext>
  )
}

/**
 * Request to join, on a private Group page's hero (`hero`) or lock (`prompt`). Once sent it reads
 * Requested, and clicking it again withdraws the request. Visitors get a link to sign in that
 * brings them back to this page. Both buttons share one request from `GroupJoinRequestProvider`,
 * which the Group page always wraps them in.
 */
export default function JoinRequestButton({ signedIn, tone }: { signedIn: boolean; tone: Tone }) {
  const shared = useSharedJoinRequest()
  if (!signedIn) return <SignInToRequest tone={tone} />
  if (!shared) return null
  return <RequestToggle request={shared} tone={tone} />
}

function SignInToRequest({ tone }: { tone: Tone }) {
  const pathname = usePathname()
  const look = LOOKS[tone].request
  return (
    <Button component={Link} href={signInPath(pathname)} variant={look.variant} sx={look.sx}>
      Request to join
    </Button>
  )
}

/** Flips as soon as it's clicked, while the server saves. */
function RequestToggle({ request: { hasRequested, isPending, toggle }, tone }: { request: JoinRequest; tone: Tone }) {
  if (!hasRequested) {
    const look = LOOKS[tone].request
    return (
      <Button variant={look.variant} onClick={toggle} disabled={isPending} sx={look.sx}>
        Request to join
      </Button>
    )
  }
  const look = LOOKS[tone].requested
  return (
    <Button variant={look.variant} onClick={toggle} disabled={isPending} aria-label="Requested. Cancel your request to join" sx={look.sx}>
      Requested
    </Button>
  )
}
