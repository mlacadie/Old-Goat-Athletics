import { boolean, index, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'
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
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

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
