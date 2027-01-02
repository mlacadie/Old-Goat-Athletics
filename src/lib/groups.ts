import 'server-only'
import { cache } from 'react'
import { and, asc, desc, eq, isNotNull, like, ne, or, sql } from 'drizzle-orm'
import { getDb } from '../db'
import { groups, joinRequests, users } from '../db/schema'
import { MAX_GROUP_LINKS } from '../data/groups'
import type { AdminGroup, Group, GroupListing, KnownCity, OwnedGroup } from '../types/group'
import type { GroupInput } from './groupForm'
import { listGroupPhotos } from './groupPhotos'
import { deleteImage } from './imageStore'
import { listRequestedGroupIds, newInviteToken } from './joinRequests'
import { listJoinedGroupIds } from './memberships'
import { canEditGroup, getGroupRole } from './viewer'

/** Paths under /groups that a Group id must never take. */
const RESERVED_IDS = new Set(['new'])

type GroupRow = typeof groups.$inferSelect

/** A Group's fields to save, plus its image: a URL, null for none, or undefined to leave it as it is. */
type GroupValues = GroupInput & { image?: string | null }

/** Turns a database row into a `Group`: empty columns become missing fields, extra links are dropped. */
function toGroup(row: GroupRow): Group {
  return {
    id: row.id,
    name: row.name,
    sport: row.sport,
    city: row.city ?? undefined,
    state: row.state ?? undefined,
    country: row.country ?? undefined,
    description: row.description,
    tags: row.tags,
    ownerId: row.ownerId,
    visibility: row.visibility,
    status: row.status,
    links: row.links.slice(0, MAX_GROUP_LINKS),
    image: row.image ?? undefined,
  }
}

/** Every Group on the Groups page, oldest first: approved ones only (see Group Approval). */
async function listGroups(): Promise<Group[]> {
  const rows = await getDb()
    .select()
    .from(groups)
    .where(eq(groups.status, 'approved'))
    .orderBy(asc(groups.createdAt), asc(groups.name))
  return rows.map(toGroup)
}

/** One Group's row, cached per request, so everything a page needs from it costs one query. */
const getGroupRow = cache(async (id: string): Promise<GroupRow | undefined> => {
  const [row] = await getDb().select().from(groups).where(eq(groups.id, id))
  return row
})

/** One Group by its id, or undefined. Cached per request, so metadata and the page share one query. */
export const getGroup = cache(async (id: string): Promise<Group | undefined> => {
  const row = await getGroupRow(id)
  return row ? toGroup(row) : undefined
})

/**
 * A private Group's invite token, or null (public Groups have none). Kept out of `Group` so it never
 * reaches the browser by accident: only the Owner's and Site Admins' Requests card, and the check
 * of an invite link, ask for it. Shares `getGroup`'s query.
 */
export async function getInviteToken(groupId: string): Promise<string | null> {
  const row = await getGroupRow(groupId)
  return row?.visibility === 'private' ? row.inviteToken : null
}

/** Every Group `userId` owns, pending and rejected ones too, sorted by name. */
export async function listOwnedGroups(userId: string): Promise<OwnedGroup[]> {
  return getDb()
    .select({ id: groups.id, name: groups.name })
    .from(groups)
    .where(eq(groups.ownerId, userId))
    .orderBy(asc(groups.name))
}

/** A URL-safe slug from a Group name: "Old Goats & Friends!" becomes "old-goats-and-friends". */
function slugify(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z\d]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '')
  return slug || 'group'
}

/** The slug, or the first free "<slug>-2", "<slug>-3", ... if another Group already has it. */
async function uniqueGroupId(name: string): Promise<string> {
  const base = slugify(name)
  const rows = await getDb()
    .select({ id: groups.id })
    .from(groups)
    // The slug is only letters, digits, and dashes, so it can't contain LIKE wildcards.
    .where(or(eq(groups.id, base), like(groups.id, `${base}-%`)))
  const taken = new Set([...rows.map((row) => row.id), ...RESERVED_IDS])
  if (!taken.has(base)) return base
  let suffix = 2
  while (taken.has(`${base}-${suffix}`)) suffix += 1
  return `${base}-${suffix}`
}

/**
 * Adds a Group owned by `ownerId` and returns its id. Public unless the input says private. Throws if
 * the Owner has no account row (see `ensureUser`), so a Group isn't added for someone who deleted their
 * account while it was saving.
 */
export async function createGroup(input: GroupValues, ownerId: string): Promise<string> {
  const id = await uniqueGroupId(input.name)
  const visibility = input.visibility ?? 'public'
  // Null without an account row, which the column refuses, so the check is in the same statement.
  const existingOwnerId = sql`(select ${users.id} from ${users} where ${users.id} = ${ownerId})`
  await getDb()
    .insert(groups)
    .values({ ...input, id, ownerId: existingOwnerId, visibility, inviteToken: visibility === 'private' ? newInviteToken() : null })
  return id
}

/**
 * The columns that change with visibility. A Group going private keeps its invite token if it
 * has one, or gets a new one; a public Group has none, so old invite links stop working.
 */
function visibilityColumns(visibility: GroupInput['visibility']) {
  if (visibility === 'private') {
    return { visibility, inviteToken: sql`coalesce(${groups.inviteToken}, ${newInviteToken()})` }
  }
  if (visibility === 'public') return { visibility, inviteToken: null }
  return {}
}

/** Who is editing a Group: the signed-in User, and whether they're a Site Admin (see `isSiteAdmin`). */
export interface GroupEditor {
  userId: string
  siteAdmin: boolean
}

/**
 * Saves changes to a Group, but only if the editor owns it or is a Site Admin. Returns false when
 * there is no such Group or the editor may not change it. The Owner and the id stay the same, so
 * links to the Group page keep working. Making a Group public drops its pending Requests to join:
 * those Users can now join it themselves.
 */
export async function updateGroup(id: string, editor: GroupEditor, input: GroupValues): Promise<boolean> {
  const { visibility, ...fields } = input
  const db = getDb()
  const updated = await db
    .update(groups)
    .set({ ...fields, ...visibilityColumns(visibility), updatedAt: new Date() })
    .where(editableBy(id, editor))
    .returning({ id: groups.id })
  if (updated.length === 0) return false
  if (visibility === 'public') await db.delete(joinRequests).where(eq(joinRequests.groupId, id))
  return true
}

/** Matches the Group only if the editor owns it or is a Site Admin, so the check is in the same statement. */
function editableBy(id: string, editor: GroupEditor) {
  return editor.siteAdmin ? eq(groups.id, id) : and(eq(groups.id, id), eq(groups.ownerId, editor.userId))
}

/**
 * Deletes a Group, its image files, and, through the foreign keys, everything stored with it
 * (Memberships, Requests to join, Group gallery photos, and so on), but only if the editor owns it or
 * is a Site Admin. Returns false when there is no such Group or the editor may not delete it.
 */
export async function deleteGroup(id: string, editor: GroupEditor): Promise<boolean> {
  // Their rows go with the Group, so note where the files are first.
  const photos = await listGroupPhotos(id)
  const [deleted] = await getDb()
    .delete(groups)
    .where(editableBy(id, editor))
    .returning({ image: groups.image })
  if (!deleted) return false
  await Promise.all([deleted.image, ...photos.map((photo) => photo.url)].map(deleteImage))
  return true
}

/**
 * Site Admins only (callers check first): approves a pending or rejected Group, so it's listed and
 * can be joined. Returns false when there is no such Group or it's already approved.
 */
export async function approveGroup(id: string): Promise<boolean> {
  const updated = await getDb()
    .update(groups)
    .set({ status: 'approved', updatedAt: new Date() })
    .where(and(eq(groups.id, id), ne(groups.status, 'approved')))
    .returning({ id: groups.id })
  return updated.length > 0
}

/**
 * Site Admins only (callers check first): rejects a pending Group. It stays hidden, and its Owner
 * sees on their Group page that it wasn't approved. Returns false unless the Group was pending.
 */
export async function rejectGroup(id: string): Promise<boolean> {
  const updated = await getDb()
    .update(groups)
    .set({ status: 'rejected', updatedAt: new Date() })
    .where(and(eq(groups.id, id), eq(groups.status, 'pending')))
    .returning({ id: groups.id })
  return updated.length > 0
}

/**
 * "Jan 5, 2026" in US Eastern time, where Old Goat Athletics is based. A fixed zone, because the
 * server runs in UTC, which would show evening dates as the next day. Server-only, so the browser
 * never renders a different string.
 */
const addedDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

/** Every Group for the Admin page, newest first, with its Owner's display name. */
export async function listGroupsForAdmin(): Promise<AdminGroup[]> {
  const rows = await getDb()
    .select({
      id: groups.id,
      name: groups.name,
      sport: groups.sport,
      city: groups.city,
      state: groups.state,
      ownerName: users.displayName,
      createdAt: groups.createdAt,
      status: groups.status,
    })
    .from(groups)
    .leftJoin(users, eq(users.id, groups.ownerId))
    .orderBy(desc(groups.createdAt), asc(groups.name))
  return rows.map(({ city, state, createdAt, ...group }) => ({
    ...group,
    location: [city, state].filter(Boolean).join(', '),
    added: addedDateFormat.format(createdAt),
  }))
}

/**
 * Every distinct city, state, and country approved Groups are in, sorted by city. Pending and
 * rejected Groups are left out, so their spellings aren't suggested to everyone.
 */
export async function listKnownCities(): Promise<KnownCity[]> {
  const rows = await getDb()
    .selectDistinct({ city: groups.city, state: groups.state, country: groups.country })
    .from(groups)
    .where(and(isNotNull(groups.city), eq(groups.status, 'approved')))
    .orderBy(asc(groups.city))
  return rows.flatMap((row) => (row.city ? [{ ...row, city: row.city }] : []))
}

/**
 * Every Group for the Groups page, marked with whether `userId` owns it, has joined it, has asked
 * to join it, or can edit it (`siteAdmin` can edit all of them). Owner ids stay on the server.
 */
export async function listGroupsFor(userId: string | null, siteAdmin: boolean): Promise<GroupListing[]> {
  const [all, joined, requested] = await Promise.all([
    listGroups(),
    userId ? listJoinedGroupIds(userId) : new Set<string>(),
    userId ? listRequestedGroupIds(userId) : new Set<string>(),
  ])
  return all.map(({ ownerId, ...group }) => {
    const role = getGroupRole({ ownerId }, userId, joined.has(group.id))
    return {
      ...group,
      isOwner: role === 'owner',
      isMember: role === 'member',
      hasRequested: role === 'user' && requested.has(group.id),
      canEdit: canEditGroup(role, siteAdmin),
    }
  })
}
