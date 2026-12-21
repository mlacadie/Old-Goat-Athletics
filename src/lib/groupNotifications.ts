import 'server-only'
import type { GroupEvent } from '../types/group'
import type { NotificationDetail } from '../types/notification'
import type { AnnouncementInput } from './announcementForm'
import { eventIsOver, formatDay, formatTimeRange } from './calendar'
import { easternNow } from './easternTime'
import { notify } from './notifications'
import { getUserDisplayName } from './users'

/**
 * What each Notification says and who gets it. Server actions call these once the change is saved.
 * `posterId` is whoever made the change, who gets one too if they're in the Group.
 */

export async function announcementPosted(
  groupId: string,
  posterId: string,
  announcement: AnnouncementInput & { id: string },
): Promise<void> {
  await notify({
    groupId,
    source: `announcement:${announcement.id}`,
    audience: 'members',
    posterId,
    write: (groupName) => ({
      subject: `${groupName}: ${announcement.title}`,
      intro: `New Announcement from ${groupName}`,
      heading: announcement.title,
      body: announcement.body,
    }),
  })
}

function whenText(event: GroupEvent): string {
  return `${formatDay(event.date)}, ${formatTimeRange(event.startTime, event.endTime)}`
}

const PACIFIC_BEHIND_EASTERN_MS = 3 * 60 * 60 * 1000

/**
 * Whether an Event is over, so there's nothing left to tell Members. Its times are the Group's local
 * time, in a time zone we don't know, so this waits until it's over in US Pacific time.
 */
function isOver(event: GroupEvent): boolean {
  const { today, time } = easternNow(new Date(Date.now() - PACIFIC_BEHIND_EASTERN_MS))
  return eventIsOver(event, today, time)
}

/** Tells a Group's Members about one of its Events, unless it's over. */
async function notifyAboutEvent(
  groupId: string,
  posterId: string,
  event: GroupEvent,
  write: (groupName: string) => { subject: string; intro: string; details?: NotificationDetail[] },
): Promise<void> {
  if (isOver(event)) return
  await notify({
    groupId,
    source: `event:${event.id}`,
    audience: 'members',
    posterId,
    write: (groupName) => ({
      heading: event.title,
      details: [
        { label: 'When', text: whenText(event) },
        { label: 'Where', text: event.location },
      ],
      body: event.description,
      ...write(groupName),
    }),
  })
}

export async function eventPosted(groupId: string, posterId: string, event: GroupEvent): Promise<void> {
  await notifyAboutEvent(groupId, posterId, event, (groupName) => ({
    subject: `${groupName}: ${event.title}, ${formatDay(event.date)}`,
    intro: `New Event from ${groupName}`,
  }))
}

/** Only for a new date, time, or location. Smaller edits, and edits to a cancelled Event, aren't worth an email. */
export async function eventChanged(
  groupId: string,
  posterId: string,
  before: GroupEvent,
  event: GroupEvent,
): Promise<void> {
  const newWhen =
    before.date !== event.date || before.startTime !== event.startTime || before.endTime !== event.endTime
  const newWhere = before.location !== event.location
  if (event.cancelled || !(newWhen || newWhere)) return
  await notifyAboutEvent(groupId, posterId, event, (groupName) => ({
    subject: `Changed: ${event.title}, ${formatDay(event.date)}`,
    intro: `${groupName} changed an Event`,
    details: [
      { label: 'When', text: whenText(event), was: newWhen ? whenText(before) : undefined },
      { label: 'Where', text: event.location, was: newWhere ? before.location : undefined },
    ],
  }))
}

export async function eventCancelled(groupId: string, posterId: string, event: GroupEvent): Promise<void> {
  await notifyAboutEvent(groupId, posterId, event, (groupName) => ({
    subject: `Cancelled: ${event.title}, ${formatDay(event.date)}`,
    intro: `${groupName} cancelled this Event`,
  }))
}

export async function eventRestored(groupId: string, posterId: string, event: GroupEvent): Promise<void> {
  await notifyAboutEvent(groupId, posterId, event, (groupName) => ({
    subject: `Back on: ${event.title}, ${formatDay(event.date)}`,
    intro: `${groupName} put this Event back on`,
  }))
}

/** Tells the Owner how Group Approval went. */
export async function groupReviewed(groupId: string, outcome: 'approved' | 'rejected'): Promise<void> {
  const approved = outcome === 'approved'
  await notify({
    groupId,
    source: `group-${outcome}`,
    audience: 'owner',
    write: (groupName) => {
      const heading = approved ? `${groupName} is approved` : `${groupName} wasn’t approved`
      return {
        subject: heading,
        intro: 'Your Group on Old Goat Athletics',
        heading,
        body: approved
          ? 'It’s now listed on the Groups page, and people can join. Post an Announcement or an Event to get it going.'
          : 'It isn’t listed on the Groups page. Only you and Old Goat Athletics staff can see it. If you think this is a mistake, get in touch through the Contact page.',
      }
    },
  })
}

/** Tells the Owner of a private Group that someone asked to join. Asking again the same day doesn't repeat it. */
export async function joinRequested(groupId: string, requesterId: string): Promise<void> {
  await notify({
    groupId,
    source: `join-request:${requesterId}`,
    audience: 'owner',
    oncePerDay: true,
    write: async (groupName) => {
      const heading = `${(await getUserDisplayName(requesterId)) ?? 'Someone'} asked to join ${groupName}`
      return {
        subject: heading,
        intro: 'Request to join',
        heading,
        body: 'Approve or decline the request on your Group page.',
      }
    },
  })
}
