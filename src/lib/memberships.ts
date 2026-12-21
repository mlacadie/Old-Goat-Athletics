import 'server-only'
import { and, asc, eq, ne, or, sql } from 'drizzle-orm'
import { getDb } from '../db'
import { groups, memberships, users } from '../db/schema'
import type { Group, GroupMember, JoinedGroup, MyGroup } from '../types/group'
import { getInitials } from './displayName'

/**
 * Makes `userId` a Member of a public Group. Does nothing if they already are, own the Group, or there
 * is no such Group, so a double-click or a stale page can't fail. Never joins a private Group (those
 * take an approved request or an invite; see joinRequests.ts) or one waiting for Group Approval. The
 * User's row must already exist (see `ensureUser` in users.ts).
 */
export async function addMembership(userId: string, groupId: string): Promise<void> {
  await getDb().execute(sql`
    insert into ${memberships} (${sql.identifier(memberships.userId.name)}, ${sql.identifier(memberships.groupId.name)})
    select ${userId}, ${groups.id} from ${groups}
    where ${groups.id} = ${groupId} and ${groups.ownerId} <> ${userId} and ${groups.visibility} = 'public'
      and ${groups.status} = 'approved'
    on conflict do nothing
  `)
}

/**
 * Ends `userId`'s Membership in the Group. Does nothing if they weren't a Member. Returns whether a
 * Membership was removed.
 */
export async function removeMembership(userId: string, groupId: string): Promise<boolean> {
  const removed = await getDb()
    .delete(memberships)
    .where(and(eq(memberships.userId, userId), eq(memberships.groupId, groupId)))
    .returning({ userId: memberships.userId })
  return removed.length > 0
}

/** Whether `userId` has joined the Group. Owners count as Members without a row; check that first. */
export async function hasJoined(userId: string, groupId: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ groupId: memberships.groupId })
    .from(memberships)
    .where(and(eq(memberships.userId, userId), eq(memberships.groupId, groupId)))
  return row !== undefined
}

/** The ids of every Group `userId` has joined (not counting Groups they own). */
export async function listJoinedGroupIds(userId: string): Promise<Set<string>> {
  const rows = await getDb()
    .select({ groupId: memberships.groupId })
    .from(memberships)
    .where(eq(memberships.userId, userId))
  return new Set(rows.map((row) => row.groupId))
}

/** The Groups `userId` joined and whether each is muted, for Notifications on the Profile, sorted by name. */
export async function listJoinedGroups(userId: string): Promise<JoinedGroup[]> {
  return getDb()
    .select({ id: groups.id, name: groups.name, muted: memberships.muted })
    .from(memberships)
    .innerJoin(groups, eq(groups.id, memberships.groupId))
    .where(eq(memberships.userId, userId))
    .orderBy(asc(groups.name))
}

/** Mutes or unmutes a Group for one of its Members. Returns false when `userId` hasn't joined it. */
export async function setMuted(userId: string, groupId: string, muted: boolean): Promise<boolean> {
  const updated = await getDb()
    .update(memberships)
    .set({ muted })
    .where(and(eq(memberships.userId, userId), eq(memberships.groupId, groupId)))
    .returning({ groupId: memberships.groupId })
  return updated.length > 0
}

/** Every Group `userId` owns or has joined, for My Groups on the profile, sorted by name. */
export async function listMyGroups(userId: string): Promise<MyGroup[]> {
  const rows = await getDb()
    .select({
      id: groups.id,
      name: groups.name,
      sport: groups.sport,
      city: groups.city,
      state: groups.state,
      ownerId: groups.ownerId,
      status: groups.status,
    })
    .from(groups)
    .leftJoin(memberships, and(eq(memberships.groupId, groups.id), eq(memberships.userId, userId)))
    .where(or(eq(groups.ownerId, userId), eq(memberships.userId, userId)))
    .orderBy(asc(groups.name))
  return rows.map(({ ownerId, city, state, ...group }) => ({
    ...group,
    location: [city, state].filter(Boolean).join(', '),
    isOwner: ownerId === userId,
  }))
}

/**
 * A Group's Members list, for its Members only (see `getMembersOnlyContent`): the Owner first,
 * then everyone else who joined, earliest first. Display names only, plus, for a Site Admin
 * (`siteAdmin`), each Member's user id so they can remove them. The Owner is left out when they have
 * no account row (Owners get one in `addGroup`, or when they open their Group page).
 */
export async function listGroupMembers(
  group: Pick<Group, 'id' | 'ownerId'>,
  viewerId: string,
  siteAdmin: boolean,
): Promise<GroupMember[]> {
  const db = getDb()
  const [owner, joined] = await Promise.all([
    db.select({ id: users.id, name: users.displayName, imageUrl: users.imageUrl }).from(users).where(eq(users.id, group.ownerId)),
    db
      .select({ id: users.id, name: users.displayName, imageUrl: users.imageUrl })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(and(eq(memberships.groupId, group.id), ne(memberships.userId, group.ownerId)))
      .orderBy(asc(memberships.joinedAt), asc(users.displayName)),
  ])
  return [...owner, ...joined].map((row, index) => {
    const isOwner = row.id === group.ownerId
    return {
      key: `member-${index}`,
      name: row.name,
      initials: getInitials(row.name),
      imageUrl: row.imageUrl,
      isOwner,
      isViewer: row.id === viewerId,
      ...(siteAdmin && !isOwner && { userId: row.id }),
    }
  })
}
