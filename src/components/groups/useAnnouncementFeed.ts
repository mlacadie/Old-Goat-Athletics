'use client'

import { useRef, useState, useTransition } from 'react'
import { fetchAnnouncements } from '../../app/groups/announcementActions'
import { ANNOUNCEMENTS_PAGE_SIZE } from '../../data/announcements'
import type { AnnouncementFeed } from '../../types/group'

export interface AnnouncementFeedState {
  /** What the page shows: the Announcements loaded so far, where the next page starts, and the total. */
  feed: AnnouncementFeed
  /** Loads the next, older page, unless one is loading or there's none left. */
  loadOlder: () => void
  /** `loadOlder` for scrolling: does nothing after a failed load, so scrolling doesn't keep retrying. */
  loadOlderOnScroll: () => void
  /** Loads again, as many as are shown, after the Owner posts, edits, or deletes one. Never throws. */
  refresh: () => Promise<void>
  isLoadingOlder: boolean
  /** The last `loadOlder` failed, so the page can offer to try again. */
  loadFailed: boolean
}

/**
 * The Group page's Announcements, loaded a page at a time: `initialFeed` (the first page, from the
 * server) to start with, then more as the list scrolls. Changes the Owner makes call `refresh`, so
 * the list (older pages included) matches what's saved without losing what's already loaded.
 */
export function useAnnouncementFeed(groupId: string, initialFeed: AnnouncementFeed): AnnouncementFeedState {
  const [feed, setFeed] = useState(initialFeed)
  const [isLoadingOlder, startTransition] = useTransition()
  const [loadFailed, setLoadFailed] = useState(false)
  // Set at once, unlike `isLoadingOlder`, so several scroll events in one frame start one request.
  const loading = useRef(false)

  const loadOlder = () => {
    const after = feed.nextCursor
    if (after === null || loading.current) return
    loading.current = true
    startTransition(async () => {
      try {
        const page = await fetchAnnouncements(groupId, after, ANNOUNCEMENTS_PAGE_SIZE)
        setLoadFailed(false)
        setFeed((current) => {
          // A refresh while this page loaded already replaced the list; this page no longer fits it.
          if (current.nextCursor !== after) return current
          const shown = new Set(current.items.map((item) => item.id))
          return { ...page, items: [...current.items, ...page.items.filter((item) => !shown.has(item.id))] }
        })
      } catch {
        setLoadFailed(true)
      } finally {
        loading.current = false
      }
    })
  }

  // After a failure, scrolling stops retrying on its own; the Try again button still does.
  const loadOlderOnScroll = () => {
    if (!loadFailed) loadOlder()
  }

  const refresh = async () => {
    try {
      setFeed(await fetchAnnouncements(groupId, null, Math.max(feed.items.length, ANNOUNCEMENTS_PAGE_SIZE)))
    } catch {
      // The change itself was saved; the list just shows the old version until the page reloads.
    }
  }

  return { feed, loadOlder, loadOlderOnScroll, refresh, isLoadingOlder, loadFailed }
}
