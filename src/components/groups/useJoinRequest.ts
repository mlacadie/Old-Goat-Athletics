'use client'

import { createContext, use, useOptimistic, useState, useTransition } from 'react'
import { cancelJoinRequest, requestToJoin } from '../../app/groups/actions'

export interface JoinRequest {
  hasRequested: boolean
  isPending: boolean
  /** Sends the request, or withdraws it if it was sent. */
  toggle: () => void
}

/** What the small message after sending or withdrawing a request says. */
export type JoinRequestNoticeKind = 'sent' | 'canceled' | 'sendFailed' | 'cancelFailed'

export interface JoinRequestWithNotice extends JoinRequest {
  notice: JoinRequestNoticeKind
  showNotice: boolean
  dismissNotice: () => void
}

/**
 * Whether the viewer has asked to join a private Group, flipped as soon as they click while the
 * server saves. The page then refreshes with the saved state; if saving failed, it flips back.
 * Either way `notice` says what happened, for a small message.
 */
export function useJoinRequestToggle(groupId: string, initiallyRequested: boolean): JoinRequestWithNotice {
  const [hasRequested, setOptimisticRequested] = useOptimistic(initiallyRequested)
  const [isPending, startTransition] = useTransition()
  // Kept after the message closes, so its text doesn't change while it fades out.
  const [notice, setNotice] = useState<JoinRequestNoticeKind>('sent')
  const [showNotice, setShowNotice] = useState(false)

  const toggle = () => {
    const requesting = !hasRequested
    setShowNotice(false)
    startTransition(async () => {
      setOptimisticRequested(requesting)
      try {
        await (requesting ? requestToJoin(groupId) : cancelJoinRequest(groupId))
        setNotice(requesting ? 'sent' : 'canceled')
      } catch {
        setNotice(requesting ? 'sendFailed' : 'cancelFailed')
      }
      setShowNotice(true)
    })
  }

  return { hasRequested, isPending, toggle, notice, showNotice, dismissNotice: () => setShowNotice(false) }
}

/** Set by `GroupJoinRequestProvider` on a private Group's page. */
export const JoinRequestContext = createContext<JoinRequest | null>(null)

/** The Group page's shared request, so its buttons (hero and lock) agree. Null elsewhere. */
export function useSharedJoinRequest(): JoinRequest | null {
  return use(JoinRequestContext)
}
