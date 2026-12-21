import 'server-only'
import { del, put } from '@vercel/blob'
import { MAX_UPLOAD_BYTES } from '../data/images'

/**
 * The top folder for this environment's files. Every environment shares one Blob store, and previews
 * run on a copy of Production's database, so this is how a preview knows not to delete a live file.
 */
const ENVIRONMENT = process.env.VERCEL_ENV ?? 'development'

/** Whether a file is a JPEG the size `shrinkImage` makes. Checks its first bytes, not what it claims to be. */
export async function isUploadableImage(file: File): Promise<boolean> {
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) return false
  const start = new Uint8Array(await file.slice(0, 3).arrayBuffer())
  return start[0] === 0xff && start[1] === 0xd8 && start[2] === 0xff
}

/** Stores an image (check `isUploadableImage` first) under a random name and returns its public URL. */
export async function storeImage(file: File): Promise<string> {
  const { url } = await put(`${ENVIRONMENT}/groups/${crypto.randomUUID()}.jpg`, file, {
    access: 'public',
    contentType: 'image/jpeg',
    token: process.env.BLOB_READ_WRITE_TOKEN,
  })
  return url
}

/**
 * Deletes a stored image, unless there is none or it belongs to another environment. Never throws: by
 * now the Group has been saved or deleted, and a leftover file does no harm.
 */
export async function deleteImage(url: string | null | undefined): Promise<void> {
  if (!url?.includes(`.blob.vercel-storage.com/${ENVIRONMENT}/`)) return
  try {
    await del(url, { token: process.env.BLOB_READ_WRITE_TOKEN })
  } catch (error) {
    console.error('Couldn’t delete a stored image', error)
  }
}
