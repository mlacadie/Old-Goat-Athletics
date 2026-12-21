import type { GroupEvent } from './group'

/** One labelled fact in a Notification, e.g. When: "Thu, Dec 17, 6:30 PM". */
export interface NotificationDetail {
  label: string
  text: string
  /** What it said before, when it changed. */
  was?: string
}

/** What a Notification says. Plain text throughout; the email adds the layout and links. */
export interface NotificationMessage {
  subject: string
  /** A short line above the heading, e.g. "New Event from Old Goat Track Club". */
  intro: string
  heading: string
  details?: NotificationDetail[]
  /** Line breaks are kept. */
  body?: string
  /** When the Event it's about is, so it isn't sent once that's over. Not shown. */
  event?: Pick<GroupEvent, 'date' | 'startTime' | 'endTime'>
  /** This copy is for whoever posted it, so they know it went out. Set when it's queued. */
  isPosterCopy?: boolean
}
