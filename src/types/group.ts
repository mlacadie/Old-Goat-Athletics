/** A link a Group Owner adds to their Group page: a website or a social profile. */
export interface GroupLink {
  /** What the link is called on the Group page, e.g. "Website" or "Instagram". */
  label: string
  url: string
}

/**
 * Who can join a Group: anyone, instantly (`public`, the default), or only through the invite link
 * or an approved Request to join (`private`).
 */
export type GroupVisibility = 'public' | 'private'

/**
 * Where a Group is in Group Approval: new Groups are `pending` until a Site Admin approves or
 * rejects them. Only `approved` Groups are listed on the Groups page and can be joined; the others
 * are seen only by their Owner and Site Admins.
 */
export type GroupStatus = 'pending' | 'approved' | 'rejected'

/** A club, team, or crew listed on the site. See docs/GLOSSARY.md and the data model in docs/ROADMAP.md. */
export interface Group {
  /** Unique, URL-safe slug, e.g. "old-goat-track-club". Also the Group page path: /groups/<id>. */
  id: string
  name: string
  /** Drives the sport filter on the Groups page. */
  sport: string
  city?: string
  /** Drives the state filter on the Groups page. A postal abbreviation ("MA") in the US and Canada. */
  state?: string
  /** ISO country code, e.g. "US" (see src/data/places.ts). */
  country?: string
  description: string
  tags: string[]
  /** The User who owns the Group and can edit its page. */
  ownerId: string
  visibility: GroupVisibility
  status: GroupStatus
  /** Website and socials shown on the Group page. Up to MAX_GROUP_LINKS; extras are dropped. */
  links?: GroupLink[]
  /** URL of the Group image, on the Group card (or the default Group image without one) and in the Group page's hero. */
  image?: string
}

/** A city some Group already uses. The Add / Edit Group form suggests these so spellings stay consistent. */
export interface KnownCity {
  city: string
  state: string | null
  country: string | null
}

/**
 * A Group as the Groups page sends it to the browser: without the Owner's user id, which stays on
 * the server, but with whether the viewer owns it, has joined it, or can edit it.
 */
export interface GroupListing extends Omit<Group, 'ownerId'> {
  isOwner: boolean
  /** The viewer owns the Group or is a Site Admin, so its card offers Edit Group. */
  canEdit: boolean
  /** The viewer joined this Group. False for the Owner, who is a Member by owning it. */
  isMember: boolean
  /** The viewer has a pending Request to join this (private) Group. */
  hasRequested: boolean
}

/** A Group in My Groups on the profile: one the User owns or has joined. */
export interface MyGroup {
  id: string
  name: string
  sport: string
  /** "City, ST", or empty when the Group has no city or state. */
  location: string
  /** The User owns this Group; otherwise they joined it. */
  isOwner: boolean
  /** Pending or rejected Groups are only ever the User's own; joined Groups are always approved. */
  status: GroupStatus
}

/** A Group the User joined, in the Notifications section of the Profile. */
export interface JoinedGroup {
  id: string
  name: string
  /** The User turned off Notifications from this Group. */
  muted: boolean
}

/**
 * One person in a Group's Members list, as the Group page sends it to Members. Only the display
 * name: never contact info. The User's id stays on the server, except for Site Admins (see `userId`).
 */
export interface GroupMember {
  /** Tells the entries apart in one Members list. */
  key: string
  /** Display name (see `getDisplayName`). */
  name: string
  initials: string
  /** Profile photo URL, or null to show the initials. */
  imageUrl: string | null
  isOwner: boolean
  /** This entry is the person viewing the page. */
  isViewer: boolean
  /**
   * The Member's user id, sent only to Site Admins so they can remove the Member. Missing for
   * everyone else, and for the Owner, who can't be removed.
   */
  userId?: string
}

/** A Group the User owns and has to delete before they can delete their account. */
export type OwnedGroup = Pick<Group, 'id' | 'name'>

/** A Group on the Admin page: enough to find it and act on it. */
export interface AdminGroup {
  id: string
  name: string
  sport: string
  /** "City, ST", or empty when the Group has no city or state. */
  location: string
  /** The Owner's display name, or null when their account is gone. */
  ownerName: string | null
  /** When the Group was added, in US Eastern time, e.g. "Jan 5, 2026". */
  added: string
  status: GroupStatus
}

/** One Announcement on a Group page: a post from the Group to its Members. */
export interface Announcement {
  id: string
  title: string
  /** Plain text; line breaks are kept when it's shown. */
  body: string
  /** When it was posted, in US Eastern time, e.g. "Dec 14" (with the year when it isn't this year's). */
  date: string
  /** Posted in the last 24 hours, so the Group page marks it New. Worked out on the server when loaded. */
  isNew: boolean
  /** It was changed after it was posted. */
  edited: boolean
}

/** A page of a Group's Announcements, newest first, and how to get the next one. */
export interface AnnouncementFeed {
  items: Announcement[]
  /** Pass back to load the next (older) page; null when this page reaches the oldest one. */
  nextCursor: string | null
  /** How many Announcements the Group has in all (from the last 6 months; older ones are deleted). */
  total: number
}

/**
 * One Event on a Group page: a workout, race, or social on a date. Dates and times are the Group's
 * local time, as the Owner wrote them. Called `GroupEvent` so it isn't mistaken for a DOM `Event`.
 */
export interface GroupEvent {
  id: string
  title: string
  /** `YYYY-MM-DD`. */
  date: string
  /** `HH:MM`, 24-hour. */
  startTime: string
  /** `HH:MM`, 24-hour, or null when the Owner didn't give one. */
  endTime: string | null
  location: string
  /** Plain text, may be empty; line breaks are kept when it's shown. */
  description: string
  cancelled: boolean
}

/**
 * How far a Group page's Events reach, when the server didn't send them all (see `listGroupEvents`):
 * Events before `from` or after `until` weren't loaded, so the next two weeks and the Calendar
 * don't step past them. Null when nothing was left out on that side.
 */
export interface EventsLoaded {
  from: string | null
  until: string | null
}

/**
 * Everything on a Group page that only Members see. Loaded on the server by
 * `getMembersOnlyContent()`, which returns null for anyone else, so none of it reaches non-members.
 */
export interface MembersOnlyContent {
  /** The Owner first (when they have an account row), then Members in the order they joined. */
  members: GroupMember[]
  /** The first page of the Group's Announcements; the page loads more as Members scroll. */
  announcements: AnnouncementFeed
  /** Recent past and upcoming Events, in date order (see `listGroupEvents`). */
  events: GroupEvent[]
  /** Where `events` stops, when the Group has more than were loaded. */
  eventsLoaded: EventsLoaded
  /** Pending requests and the invite link: for the Owner and Site Admins, on private Groups only. */
  requests?: PrivateGroupRequests
}

/**
 * How the viewer of a private Group's page can get in, when they aren't a Member: whether they
 * already asked, and the invite token when they opened a working invite link.
 */
export interface PrivateGroupAccess {
  /** The viewer has a pending Request to join. Always false for Visitors. */
  requested: boolean
  /** The token from the page's address, only when it's the Group's current invite token. */
  invite?: string
  /** The address had an invite token that no longer works (the Owner reset the link). */
  inviteExpired: boolean
}

/** A User asking to join a private Group, as the Owner and Site Admins see them. */
export interface PendingJoinRequest {
  /** The requester's user id, so the Owner can approve or decline them. */
  userId: string
  /** Display name (see `getDisplayName`). Never contact info. */
  name: string
  initials: string
  imageUrl: string | null
}

/** What the Requests card on a private Group's page shows the Owner and Site Admins. */
export interface PrivateGroupRequests {
  /** Oldest first. */
  pending: PendingJoinRequest[]
  /** The invite link's path, e.g. "/groups/old-goat-track-club?invite=abc". The page adds the site. */
  invitePath: string
}

/** A photo in a Group's Group gallery. */
export interface GroupPhoto {
  id: string
  url: string
}
