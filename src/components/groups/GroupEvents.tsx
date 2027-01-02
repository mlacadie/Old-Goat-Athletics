'use client'

import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { eventIsOver, nowTimeKey, todayKey, type DateKey, type TimeOfDay } from '../../lib/calendar'
import type { EventsLoaded, GroupEvent } from '../../types/group'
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
 * Shares the Group page's Events (upcoming and recent past ones) between Next up, the next two weeks,
 * and the Calendar: picking an Event on the strip or the Calendar shows it in Next up. For the Owner
 * and Site Admins (`canManage`) it also holds the Event form (`EventDialog`), which + Event and Edit
 * Event open.
 *
 * `serverToday` and `serverTime` are now on the server (US Eastern), used for the first render so it
 * matches the HTML; the browser then switches to the viewer's own today and time. Next up skips
 * Events that are already over (see `eventIsOver`), but they stay on the strip and the Calendar.
 */
export default function GroupEventsProvider({
  groupId,
  events,
  loaded,
  serverToday,
  serverTime,
  canManage,
  children,
}: {
  groupId: string
  events: GroupEvent[]
  loaded: EventsLoaded
  serverToday: DateKey
  serverTime: TimeOfDay
  canManage: boolean
  children: ReactNode
}) {
  const today = useSyncExternalStore(subscribeToNothing, todayKey, () => serverToday)
  const now = useSyncExternalStore(subscribeToNothing, nowTimeKey, () => serverTime)
  const [pickedId, setPickedId] = useState<string>()
  const [editor, setEditor] = useState<Editor>({ open: false, key: 0 })

  const next = events.find((event) => !event.cancelled && !eventIsOver(event, today, now))
  const canPick = (event: GroupEvent) => event.date >= today || !eventIsOver(event, today, now)
  // A picked Event that was since deleted (or is now past) falls back to the next one. Past Events
  // never go in Next up: the strip and the Calendar show their details in a tooltip instead.
  const shown = events.find((event) => event.id === pickedId && canPick(event)) ?? next

  return (
    <GroupEventsContext
      value={{
        today,
        events,
        loaded,
        shown,
        shownIsNext: shown !== undefined && shown === next,
        shownIsOver: shown !== undefined && eventIsOver(shown, today, now),
        pickedId: shown?.id === pickedId ? pickedId : undefined,
        canPick,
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
