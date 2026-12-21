'use server'

import { revalidatePath } from 'next/cache'
import { groupPath, MAX_GROUP_PHOTOS } from '../../data/groups'
import { getGroupManagerId } from '../../lib/groupManager'
import { addGroupPhoto, deleteGroupPhoto, orderGroupPhotos } from '../../lib/groupPhotos'
import { assertText, isUuid } from '../../lib/ids'
import { deleteImage, isUploadableImage, storeImage } from '../../lib/imageStore'
import { canArrangePhotos, canRemovePhotos } from '../../lib/viewer'

const NOT_OWNER = 'Only the Group Owner can add or reorder photos. If that’s you, sign in again.'

/**
 * Owner only: adds the form's `photo` to the end of the Group gallery, then refreshes the Group page.
 * Returns why it couldn't, if it couldn't.
 */
export async function addPhoto(groupId: string, formData: FormData): Promise<{ error?: string }> {
  assertText(groupId)
  const manager = await getGroupManagerId(groupId, canArrangePhotos, 'photos')
  if ('error' in manager) return { error: NOT_OWNER }

  const photo = formData.get('photo')
  if (!(photo instanceof File) || !(await isUploadableImage(photo))) {
    return { error: 'That photo couldn’t be used. Try another one.' }
  }

  const url = await storeImage(photo)
  let added = false
  try {
    added = await addGroupPhoto(groupId, url)
  } finally {
    // Full, or the database failed: don't leave a file no gallery uses.
    if (!added) await deleteImage(url)
  }
  revalidatePath(groupPath(groupId))
  return added ? {} : { error: `A Group can have up to ${MAX_GROUP_PHOTOS} photos. Remove one to add another.` }
}

/** Owner only: puts the Group gallery's photos in the order of `ids`, then refreshes the Group page. */
export async function reorderPhotos(groupId: string, ids: string[]): Promise<void> {
  assertText(groupId)
  if (!Array.isArray(ids) || ids.length > MAX_GROUP_PHOTOS) throw new Error('Bad request.')
  assertText(...ids)
  if (!ids.every(isUuid)) throw new Error('Bad request.')
  const manager = await getGroupManagerId(groupId, canArrangePhotos, 'photos')
  if ('error' in manager) throw new Error(NOT_OWNER)
  await orderGroupPhotos(groupId, ids)
  revalidatePath(groupPath(groupId))
}

/**
 * Owner or Site Admin: removes a photo from the Group gallery and deletes its file, then refreshes the
 * Group page. An error if it's already gone or the User may not remove it.
 */
export async function removePhoto(groupId: string, id: string): Promise<void> {
  assertText(groupId, id)
  const manager = await getGroupManagerId(groupId, canRemovePhotos, 'photos')
  if ('error' in manager) throw new Error(manager.error)
  const url = isUuid(id) ? await deleteGroupPhoto(groupId, id) : null
  await deleteImage(url)
  revalidatePath(groupPath(groupId))
  if (!url) throw new Error('That photo was already removed.')
}
