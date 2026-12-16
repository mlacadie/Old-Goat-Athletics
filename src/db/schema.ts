import { sql } from 'drizzle-orm'
import { boolean, check, date, index, jsonb, pgTable, primaryKey, text, time, timestamp, uuid } from 'drizzle-orm/pg-core'
import type { GroupLink } from '../types/group'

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
     * Announcement outlives its author's account, like `groups.ownerId`.
     */
    authorId: text('author_id').notNull(),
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
 * or a Site Admin from the Group page; Members see upcoming ones in Next up and on the Calendar.
 * Dates and times are the Group's own local time, stored as written, with no time zone. Rows go
 * away with their Group.
 */
export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    /** The Clerk user id of whoever posted it. Not a foreign key, like `announcements.authorId`. */
    authorId: text('author_id').notNull(),
    title: text('title').notNull(),
    /** The day it happens, `YYYY-MM-DD`. */
    date: date('date').notNull(),
    startTime: time('start_time').notNull(),
    /** Optional; when set, later than `startTime` on the same day. */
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
