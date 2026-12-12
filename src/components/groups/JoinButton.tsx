'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button, Stack } from '@mui/material'
import { colors } from '../../theme'
import { signInPath } from '../../data/navLinks'
import ConfirmDialog from '../common/ConfirmDialog'
import MemberChip from './MemberChip'
import { MembershipErrorSnackbar } from './GroupMembership'
import { useMembershipToggle, useSharedMembership, type Membership } from './useMembership'
import { cardActionButtonSx, heroButtonSx, heroOutlinedButtonSx, promptButtonSx } from './styles'

export type JoinStatus = 'visitor' | 'user' | 'member'
type Tone = 'card' | 'hero' | 'prompt'

/**
 * How the button looks on a Group card, on the Group page's hero, and in the members-only join
 * prompt, before and after joining. `signIn` is the label Visitors see. The join prompt is only
 * shown to non-members, so once they join it just waits for the page to unlock.
 */
const LOOKS = {
  card: {
    join: { label: 'Join', variant: 'contained', sx: cardActionButtonSx },
    leave: { label: 'Leave', variant: 'outlined', sx: { ...cardActionButtonSx, color: colors.navy, borderColor: colors.navy } },
    signIn: 'Join',
    wrapperSx: { flex: 1, display: 'flex' },
  },
  hero: {
    join: { label: 'Join Group', variant: 'contained', sx: heroButtonSx },
    leave: { label: 'Leave', variant: 'outlined', sx: heroOutlinedButtonSx },
    signIn: 'Join Group',
    wrapperSx: { flexShrink: 0, alignItems: 'center' },
  },
  prompt: {
    join: { label: 'Join Group', variant: 'contained', sx: promptButtonSx },
    leave: { label: 'Joining…', variant: 'contained', sx: promptButtonSx },
    signIn: 'Sign in to join',
    wrapperSx: { alignItems: 'center' },
  },
} as const

/**
 * Join, or Leave for Members, on a Group card (`card`), the Group page's hero (`hero`), or the
 * members-only join prompt (`prompt`). Visitors get a link to sign in that brings them back to
 * this page. On the Group page, the buttons share one Membership (see `GroupMembershipProvider`).
 *
 * On a private Group (`isPrivate`) this is only shown to Members, and Leave asks first, since
 * getting back in takes a new Request to join.
 */
export default function JoinButton({
  groupId,
  status,
  tone,
  isPrivate = false,
}: {
  groupId: string
  status: JoinStatus
  tone: Tone
  isPrivate?: boolean
}) {
  const shared = useSharedMembership()
  if (status === 'visitor') return <SignInToJoin tone={tone} />
  if (shared) return <JoinToggle membership={shared} tone={tone} isPrivate={isPrivate} />
  return <StandaloneJoinToggle groupId={groupId} initiallyMember={status === 'member'} tone={tone} isPrivate={isPrivate} />
}

function SignInToJoin({ tone }: { tone: Tone }) {
  const pathname = usePathname()
  const look = LOOKS[tone].join
  return (
    <Button component={Link} href={signInPath(pathname)} variant={look.variant} sx={look.sx}>
      {LOOKS[tone].signIn}
    </Button>
  )
}

/** A Join button with a Membership of its own (a Group card), and its own error message. */
function StandaloneJoinToggle({
  groupId,
  initiallyMember,
  tone,
  isPrivate,
}: {
  groupId: string
  initiallyMember: boolean
  tone: Tone
  isPrivate: boolean
}) {
  const { failedAction, showError, dismissError, ...membership } = useMembershipToggle(groupId, initiallyMember)
  return (
    <>
      <JoinToggle membership={membership} tone={tone} isPrivate={isPrivate} />
      <MembershipErrorSnackbar failedAction={failedAction} showError={showError} dismissError={dismissError} />
    </>
  )
}

/**
 * Flips as soon as it's clicked, while the server saves. On the hero, Members also get a Member
 * badge. Leaving a private Group asks first, and reads Leaving… until the page refreshes into
 * Request to join.
 */
function JoinToggle({
  membership: { isMember, isPending, toggle },
  tone,
  isPrivate,
}: {
  membership: Membership
  tone: Tone
  isPrivate: boolean
}) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const look = LOOKS[tone][isMember ? 'leave' : 'join']
  const leavingPrivate = isPrivate && !isMember && isPending

  const onClick = () => {
    if (isPrivate && isMember) setConfirmOpen(true)
    else toggle()
  }

  return (
    <Stack direction="row" spacing={1.5} sx={LOOKS[tone].wrapperSx}>
      {tone === 'hero' && isMember && <MemberChip tone="dark" />}
      <Button variant={look.variant} onClick={onClick} disabled={isPending} sx={look.sx}>
        {leavingPrivate ? 'Leaving…' : look.label}
      </Button>
      {isPrivate && (
        <ConfirmDialog
          open={confirmOpen}
          title="Leave this private Group?"
          confirmLabel="Leave"
          pending={false}
          onConfirm={() => {
            setConfirmOpen(false)
            toggle()
          }}
          onClose={() => setConfirmOpen(false)}
        >
          To join again, you&rsquo;ll need a new invite or an approved request.
        </ConfirmDialog>
      )}
    </Stack>
  )
}
