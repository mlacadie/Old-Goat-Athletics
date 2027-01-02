'use client'

import { createContext, use } from 'react'
import type { DateKey } from '../../lib/calendar'
import type { EventsLoaded, GroupEvent } from '../../types/group'

/** What Next up and the Calendar share on a Group page. Set by `GroupEventsProvider`. */
export interface GroupEvents {
  /** Today for the viewer (the server's today until the page loads in the browser). */
  today: DateKey
  /** The Group's Events in date order, recent past ones and upcoming ones, cancelled ones included. */
  events: GroupEvent[]
  /** Where `events` stops, when the Group has more; the strip and the Calendar don't step past it. */
  loaded: EventsLoaded
  /** The Event in Next up: the one the viewer picked, else the next one that isn't cancelled. */
  shown: GroupEvent | undefined
  /** `shown` already finished today (the viewer picked it on the strip or the Calendar). */
  shownIsOver: boolean
  /** `shown` is the next Event (rather than a later one the viewer picked). */
  shownIsNext: boolean
  /**
   * The Event the viewer picked on the Calendar, if it is still the one shown. Undefined while Next up
   * shows the next Event by default, so nothing reads as pressed before the viewer picks.
   */
  pickedId: string | undefined
  /** Whether an Event can go in Next up: it's today or later, or from last night and still going. */
  canPick: (event: GroupEvent) => boolean
  /** Shows an Event in Next up. */
  pick: (eventId: string) => void
  /** The viewer is the Owner or a Site Admin, so can add and edit Events. */
  canManage: boolean
  /** Opens the Event form: empty to add one, or filled in to edit `event`. */
  openEditor: (event?: GroupEvent) => void
}

export const GroupEventsContext = createContext<GroupEvents | null>(null)

/** The Event that picking a day shows: its first that can be picked and isn't cancelled, if any. Undefined on past days. */
export function eventToPick(dayEvents: GroupEvent[], canPick: GroupEvents['canPick']): GroupEvent | undefined {
  const pickable = dayEvents.filter(canPick)
  return pickable.find((event) => !event.cancelled) ?? pickable[0]
}

/** The Group page's Events, from the nearest `GroupEventsProvider`. */
export function useGroupEvents(): GroupEvents {
  const events = use(GroupEventsContext)
  if (!events) throw new Error('useGroupEvents needs a GroupEventsProvider around it.')
  return events
}
