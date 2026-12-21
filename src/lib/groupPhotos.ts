import 'server-only'
import { and, asc, eq, sql } from 'drizzle-orm'
import { MAX_GROUP_PHOTOS } from '../data/groups'
import { getDb } from '../db'
import { groupPhotos, groups } from '../db/schema'
import type { GroupPhoto } from '../types/group'

/** A Group's photos, in the Owner's order. */
export async function listGroupPhotos(groupId: string): Promise<GroupPhoto[]> {
  return getDb()
    .select({ id: groupPhotos.id, url: groupPhotos.url })
    .from(groupPhotos)
    .where(eq(groupPhotos.groupId, groupId))
    .orderBy(asc(groupPhotos.position), asc(groupPhotos.createdAt))
}

/** Adds a stored photo to the end of a Group's gallery. Returns false when the gallery is full or the Group is gone. */
export async function addGroupPhoto(groupId: string, url: string): Promise<boolean> {
  const db = getDb()
  // Locking the Group first makes photos added at the same moment take turns, so they can't both
  // take the last place. A batch runs as one transaction.
  const [, added] = await db.batch([
    db.select({ id: groups.id }).from(groups).where(eq(groups.id, groupId)).for('update'),
    db.execute(sql`
      insert into group_photos (group_id, url, position)
      select g.id, ${url}, coalesce((select max(position) from group_photos where group_id = g.id), -1) + 1
      from groups g
      where g.id = ${groupId}
        and (select count(*) from group_photos where group_id = g.id) < ${MAX_GROUP_PHOTOS}
      returning id
    `),
  ])
  return added.rows.length > 0
}

/** Puts a Group's photos in the order of `ids`. Ids that aren't this Group's photos are ignored. */
export async function orderGroupPhotos(groupId: string, ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const order = sql`array[${sql.join(
    ids.map((id) => sql`${id}::uuid`),
    sql`, `,
  )}]`
  await getDb()
    .update(groupPhotos)
    .set({ position: sql`array_position(${order}, ${groupPhotos.id}) - 1` })
    .where(and(eq(groupPhotos.groupId, groupId), sql`${groupPhotos.id} = any(${order})`))
}

/** Takes a photo out of a Group's gallery and returns its URL, so its file can be deleted. Null if it's already gone. */
export async function deleteGroupPhoto(groupId: string, id: string): Promise<string | null> {
  const [deleted] = await getDb()
    .delete(groupPhotos)
    .where(and(eq(groupPhotos.groupId, groupId), eq(groupPhotos.id, id)))
    .returning({ url: groupPhotos.url })
  return deleted?.url ?? null
}
