import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, asc, eq, sql } from 'drizzle-orm'
import { getDb } from '../db'
import { groups, joinRequests, memberships, users } from '../db/schema'
import type { PendingJoinRequest } from '../types/group'
import { getInitials } from './displayName'

/**
 * Private Groups: Requests to join and invite links. Users can't join a private Group directly
 * (`addMembership` refuses); they become Members when the Owner or a Site Admin approves their
 * request, or when they accept an invite with the Group's current invite token.
 */

/** A new secret for a private Group's invite link: 24 URL-safe characters, too many to guess. */
export function newInviteToken(): string {
  return randomBytes(18).toString('base64url')
}

/** Runs a statement that selects one boolean `ok` column, and returns it. */
async function selectOk(query: ReturnType<typeof sql>): Promise<boolean> {
  const result = await getDb().execute<{ ok: boolean }>(query)
  return result.rows[0]?.ok === true
}

/**
 * Asks to join a private Group for `userId`. Does nothing if they already asked, are a Member, own
 * the Group, or the Group is public or missing, so a double-click or a stale page can't fail. The
 * User's row must already exist (see `ensureUser`).
 */
export async function addJoinRequest(userId: string, groupId: string): Promise<void> {
  await getDb().execute(sql`
    insert into ${joinRequests} (user_id, group_id)
    select ${userId}, ${groups.id} from ${groups}
    where ${groups.id} = ${groupId}
      and ${groups.visibility} = 'private'
      and ${groups.ownerId} <> ${userId}
      and not exists (
        select 1 from ${memberships}
        where ${memberships.userId} = ${userId} and ${memberships.groupId} = ${groupId}
      )
    on conflict do nothing
  `)
}

/** Withdraws or declines `userId`'s request to join the Group. Returns whether there was one. */
export async function removeJoinRequest(userId: string, groupId: string): Promise<boolean> {
  const removed = await getDb()
    .delete(joinRequests)
    .where(and(eq(joinRequests.userId, userId), eq(joinRequests.groupId, groupId)))
    .returning({ userId: joinRequests.userId })
  return removed.length > 0
}

/**
 * Approves `userId`'s request to join the Group: deletes it and makes them a Member, in one
 * statement. Returns false when there was no such request (it was withdrawn, or someone else
 * already handled it).
 */
export async function approveJoinRequest(userId: string, groupId: string): Promise<boolean> {
  return selectOk(sql`
    with request as (
      delete from ${joinRequests}
      where ${joinRequests.userId} = ${userId} and ${joinRequests.groupId} = ${groupId}
      returning user_id, group_id
    ), joined as (
      insert into ${memberships} (user_id, group_id)
      select user_id, group_id from request
      on conflict do nothing
    )
    select exists (select 1 from request) as ok
  `)
}

/** Whether `userId` has a pending request to join the Group. */
export async function hasRequested(userId: string, groupId: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ groupId: joinRequests.groupId })
    .from(joinRequests)
    .where(and(eq(joinRequests.userId, userId), eq(joinRequests.groupId, groupId)))
  return row !== undefined
}

/** The ids of every Group `userId` has a pending request to join. */
export async function listRequestedGroupIds(userId: string): Promise<Set<string>> {
  const rows = await getDb()
    .select({ groupId: joinRequests.groupId })
    .from(joinRequests)
    .where(eq(joinRequests.userId, userId))
  return new Set(rows.map((row) => row.groupId))
}

/**
 * A private Group's pending requests, oldest first, for its Owner and Site Admins only (see
 * `getMembersOnlyContent`). Display names and photos, never contact info.
 */
export async function listPendingRequests(groupId: string): Promise<PendingJoinRequest[]> {
  const rows = await getDb()
    .select({ userId: users.id, name: users.displayName, imageUrl: users.imageUrl })
    .from(joinRequests)
    .innerJoin(users, eq(users.id, joinRequests.userId))
    .where(eq(joinRequests.groupId, groupId))
    .orderBy(asc(joinRequests.requestedAt), asc(users.displayName))
  return rows.map((row) => ({ ...row, initials: getInitials(row.name) }))
}

/** A private Group's invite token, or null (public Groups have none). Owner and Site Admins only. */
export async function getInviteToken(groupId: string): Promise<string | null> {
  const [row] = await getDb()
    .select({ inviteToken: groups.inviteToken })
    .from(groups)
    .where(and(eq(groups.id, groupId), eq(groups.visibility, 'private')))
  return row?.inviteToken ?? null
}

/**
 * Gives a private Group a new invite token, so links sent before stop working. Callers check the
 * User may manage the Group. Returns false when there is no such private Group.
 */
export async function resetInviteToken(groupId: string): Promise<boolean> {
  const updated = await getDb()
    .update(groups)
    .set({ inviteToken: newInviteToken(), updatedAt: new Date() })
    .where(and(eq(groups.id, groupId), eq(groups.visibility, 'private')))
    .returning({ id: groups.id })
  return updated.length > 0
}

/**
 * Makes `userId` a Member of a private Group through its invite link, and clears any request they
 * had pending. Returns false (and changes nothing) unless `token` is the Group's current invite
 * token. Accepting again, or as the Owner, does nothing but still counts as valid.
 */
export async function acceptInvite(userId: string, groupId: string, token: string): Promise<boolean> {
  return selectOk(sql`
    with invited as (
      select ${groups.id} as id, ${groups.ownerId} as owner_id from ${groups}
      where ${groups.id} = ${groupId}
        and ${groups.visibility} = 'private'
        and ${groups.inviteToken} = ${token}
    ), joined as (
      insert into ${memberships} (user_id, group_id)
      select ${userId}, id from invited where owner_id <> ${userId}
      on conflict do nothing
    ), cleared as (
      delete from ${joinRequests}
      where ${joinRequests.userId} = ${userId} and ${joinRequests.groupId} in (select id from invited)
    )
    select exists (select 1 from invited) as ok
  `)
}
