import 'server-only'
import { REMOVE_IMAGE } from '../data/images'
import { isUploadableImage } from './imageStore'

/** A new Group image file, null to remove the image, or undefined to leave it as it is. */
export type ImageChange = File | null | undefined

/** Reads and checks the Group image from the Add / Edit Group form. */
export async function parseGroupImage(
  formData: FormData,
): Promise<{ ok: true; change: ImageChange } | { ok: false; error: string }> {
  const value = formData.get('image')
  if (value === REMOVE_IMAGE) return { ok: true, change: null }
  if (!(value instanceof File)) return { ok: true, change: undefined }
  if (await isUploadableImage(value)) return { ok: true, change: value }
  return { ok: false, error: 'That image couldn’t be used. Try another one.' }
}
