import { sql } from 'drizzle-orm'
import { boolean, check, date, index, integer, jsonb, pgTable, primaryKey, text, time, timestamp, uuid } from 'drizzle-orm/pg-core'
import type { GroupLink } from '../types/group'
import type { NotificationMessage } from '../types/notification'

/**
 * A User (someone with an account). Clerk owns sign-in; this row mirrors what the site needs
 * so later features can join Users to Groups in SQL. `id` is the Clerk user id.
 */
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  displayName: text('display_name').notNull(),
  /** Primary email from Clerk; null if the account has none. */
  email: text('email'),
  /** The User's profile photo URL from Clerk; null when they haven't added one. Shown in Members lists. */
  imageUrl: text('image_url'),
  /** Notification preference: email the User when their Groups post. */
  emailNotifications: boolean('email_notifications').notNull().default(true),
  /**
   * The secret in the unsubscribe link of every email to this User, so it works without signing in.
   * It can only turn Notifications off.
   */
  unsubscribeToken: uuid('unsubscribe_token').notNull().unique().defaultRandom(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/**
 * A Group listed on the Groups page. `id` is its URL slug (/groups/<id>). See the `Group` type in
 * src/types/group.ts, which lib/groups.ts maps rows to.
 */
export const groups = pgTable('groups', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  sport: text('sport').notNull(),
  city: text('city'),
  state: text('state'),
  country: text('country'),
  description: text('description').notNull(),
  tags: text('tags').array().notNull().default([]),
  /** Up to MAX_GROUP_LINKS links, each a label and a URL. */
  links: jsonb('links').$type<GroupLink[]>().notNull().default([]),
  image: text('image'),
  /** Unused: the site has one Group image and no separate banner. */
  banner: text('banner'),
  /**
   * The Group Owner's Clerk user id. Not a foreign key to users, so a Group never depends on its
   * Owner's row existing (it may be missing in local development, where the Clerk webhook can't reach).
   */
  ownerId: text('owner_id').notNull(),
  /**
   * Who can join: anyone joins a `public` Group instantly; a `private` Group only through its
   * invite link or a Request to join the Owner approves (see `joinRequests`).
   */
  visibility: text('visibility', { enum: ['public', 'private'] }).notNull().default('public'),
  /**
   * The secret in a private Group's invite link; null for public Groups. Resetting it stops old
   * invite links working. Only the Owner and Site Admins ever see it.
   */
  inviteToken: text('invite_token').unique(),
  /**
   * Group Approval: new Groups start `pending` and only the Owner and Site Admins see them until a
   * Site Admin approves them. `rejected` Groups stay hidden the same way (kept, not deleted, so the
   * Owner sees why on their Group page). Only `approved` Groups are listed and can be joined.
   */
  status: text('status', { enum: ['pending', 'approved', 'rejected'] }).notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  // The enum above is only checked in TypeScript; this stops the database storing any other status.
  check('groups_status_check', sql`${table.status} in ('pending', 'approved', 'rejected')`),
])

/**
 * A Membership: a User who joined a Group, which makes them a Member. Each User joins a Group at
 * most once. The Group Owner has no row here: owning a Group already makes them a Member (see
 * `groups.ownerId`). Rows go away when their User or Group is deleted.
 */
export const memberships = pgTable(
  'memberships',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
    /** The Member turned off Notifications from this Group. Leaving and joining again turns them back on. */
    muted: boolean('muted').notNull().default(false),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.groupId] }),
    // The primary key covers "this User's Groups"; this covers "this Group's Members".
    index('memberships_group_id_idx').on(table.groupId),
  ],
)

/**
 * A Request to join: a User asking to join a private Group. Approving it (the Owner or a Site Admin)
 * makes a Membership and deletes the request; declining just deletes it, so the User can ask again.
 * At most one pending request per User and Group. Rows go away with their User or Group.
 */
export const joinRequests = pgTable(
  'join_requests',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.groupId] }),
    // The primary key covers "this User's requests"; this covers "this Group's requests".
    index('join_requests_group_id_idx').on(table.groupId),
  ],
)

/**
 * An Announcement: a post from a Group to its Members (news, updates, reminders). Written by the
 * Group Owner or a Site Admin from the Group page, and shown to Members newest first. Rows go away
 * with their Group.
 */
export const announcements = pgTable(
  'announcements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    /**
     * The Clerk user id of whoever posted it (the Owner or a Site Admin). Not a foreign key, so an
     * Announcement outlives its author's account; `deleteUser` (lib/users.ts) clears it to null.
     */
    authorId: text('author_id'),
    title: text('title').notNull(),
    /** Plain text. Line breaks are kept when it's shown. */
    body: text('body').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    /** When it was last edited, or null if never: edited Announcements say so. */
    editedAt: timestamp('edited_at', { withTimezone: true }),
  },
  (table) => [
    // A Group's Announcements, newest first.
    index('announcements_group_id_created_at_idx').on(table.groupId, table.createdAt.desc()),
  ],
)

/**
 * An Event: something a Group has on a date (a workout, race, or social). Posted by the Group Owner
 * or a Site Admin from the Group page; Members see them in Next up, on the next two weeks, and on the
 * Calendar, past ones too. Dates and times are the Group's own local time, stored as written, with
 * no time zone. Rows go away with their Group.
 */
export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    /** The Clerk user id of whoever posted it; null once they delete their account, like `announcements.authorId`. */
    authorId: text('author_id'),
    title: text('title').notNull(),
    /** The day it happens, `YYYY-MM-DD`. */
    date: date('date').notNull(),
    startTime: time('start_time').notNull(),
    /** Optional. Earlier than `startTime` when the Event runs past midnight, into the next day. */
    endTime: time('end_time'),
    location: text('location').notNull(),
    /** Plain text, may be empty. Line breaks are kept when it's shown. */
    description: text('description').notNull().default(''),
    /** Cancelled Events stay listed, marked cancelled, until the Owner deletes them. */
    cancelled: boolean('cancelled').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // A Group's Events in date order.
    index('events_group_id_date_idx').on(table.groupId, table.date),
  ],
)

/**
 * A Notification: one email to one User about something in a Group. Queued when it happens, then
 * sent by `sendQueuedNotifications` (lib/notifications.ts). Kept for a month, then deleted. Rows go
 * away with their User or Group.
 */
export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    /** What it's about, e.g. `announcement:<id>`, `event:<id>`, or `join-request:<user id>`. */
    source: text('source').notNull(),
    /** What the email says, as it was when it was queued. */
    message: jsonb('message').$type<NotificationMessage>().notNull(),
    /**
     * Notifications with the same key are sent in one request, and the key stops the email service
     * sending them again if that request is retried.
     */
    batchKey: text('batch_key').notNull(),
    /** `skipped`: by the time it was sent, the User had left, muted the Group, or turned email off, or it was out of date. */
    status: text('status', { enum: ['queued', 'sent', 'failed', 'skipped'] }).notNull().default('queued'),
    /** When a sender last picked it up, so two never send the same one at once. */
    claimedAt: timestamp('claimed_at', { withTimezone: true }),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('notifications_status_check', sql`${table.status} in ('queued', 'sent', 'failed', 'skipped')`),
    // The next ones to send, and the ones old enough to delete.
    index('notifications_status_created_at_idx').on(table.status, table.createdAt),
    index('notifications_batch_key_idx').on(table.batchKey),
    // Whether a Group's Owner already heard about something.
    index('notifications_group_id_source_idx').on(table.groupId, table.source),
  ],
)

/**
 * A photo in a Group's Group gallery, added by the Group Owner and seen by everyone who can see the
 * Group page. Up to MAX_GROUP_PHOTOS per Group. Rows go away with their Group; the files they point to
 * are deleted by the code that deletes the row.
 */
export const groupPhotos = pgTable(
  'group_photos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    /** The file in Vercel Blob. */
    url: text('url').notNull(),
    /** Photos show lowest first. Removing one leaves a gap, which is fine. */
    position: integer('position').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // A Group's photos in order.
    index('group_photos_group_id_position_idx').on(table.groupId, table.position),
  ],
)
