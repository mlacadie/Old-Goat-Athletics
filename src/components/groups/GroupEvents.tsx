'use client'

import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { todayKey, type DateKey } from '../../lib/calendar'
import type { GroupEvent } from '../../types/group'
import EventDialog from './EventDialog'
import { GroupEventsContext } from './useGroupEvents'

// Today never needs to update while the page is open, so there's nothing to subscribe to.
const subscribeToNothing = () => () => {}

/** Which Event the form is for (none: a new one), and a fresh key each time it opens, so it starts from that Event. */
interface Editor {
  open: boolean
  event?: GroupEvent
  key: number
}

/**
 * Shares the Group page's upcoming Events between Next up and the Calendar: picking an Event on the
 * Calendar shows it in Next up. For the Owner and Site Admins (`canManage`) it also holds the Event
 * form (`EventDialog`), which + Event and Edit Event open.
 *
 * `serverToday` is today on the server, used for the first render so it matches the HTML; the
 * browser then switches to the viewer's own today, which differs near midnight or across time zones.
 */
export default function GroupEventsProvider({
  groupId,
  events,
  serverToday,
  canManage,
  children,
}: {
  groupId: string
  events: GroupEvent[]
  serverToday: DateKey
  canManage: boolean
  children: ReactNode
}) {
  const today = useSyncExternalStore(subscribeToNothing, todayKey, () => serverToday)
  const [pickedId, setPickedId] = useState<string>()
  const [editor, setEditor] = useState<Editor>({ open: false, key: 0 })

  // The server sends Events from yesterday on, so every viewer's today is covered; drop any already past here.
  const upcoming = events.filter((event) => event.date >= today)
  const next = upcoming.find((event) => !event.cancelled)
  // A picked Event that was since deleted (or is past) falls back to the next one.
  const shown = upcoming.find((event) => event.id === pickedId) ?? next

  return (
    <GroupEventsContext
      value={{
        today,
        upcoming,
        shown,
        shownIsNext: shown !== undefined && shown === next,
        pickedId: shown?.id === pickedId ? pickedId : undefined,
        pick: setPickedId,
        canManage,
        openEditor: (event) => setEditor((current) => ({ open: true, event, key: current.key + 1 })),
      }}
    >
      {children}
      {canManage && (
        <EventDialog
          key={editor.key}
          groupId={groupId}
          event={editor.event}
          today={today}
          open={editor.open}
          onClose={() => setEditor((current) => ({ ...current, open: false }))}
        />
      )}
    </GroupEventsContext>
  )
}
