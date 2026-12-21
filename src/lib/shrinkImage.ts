import { IMAGE_ACCEPT, MAX_PICKED_MB, MAX_UPLOAD_BYTES } from '../data/images'

/** An image ready to upload, and a data URL that previews it. */
export interface ShrunkImage {
  file: File
  previewUrl: string
}

/** A problem with the picked file, worded for the User. */
export class ImageError extends Error {}

/** Lower and lower JPEG quality, until the image fits the upload limit. */
const QUALITIES = [0.85, 0.7, 0.5]

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
}

/**
 * Browser only: turns a picked JPG, PNG, or WebP into a JPEG no longer than `maxSide` on either side,
 * so uploads are quick and small. Redrawing it also drops hidden data such as where a photo was taken.
 * Throws an `ImageError` if the file can't be used.
 */
export async function shrinkImage(picked: File, maxSide: number): Promise<ShrunkImage> {
  if (!IMAGE_ACCEPT.split(',').includes(picked.type)) throw new ImageError('Choose a JPG, PNG, or WebP image.')
  if (picked.size > MAX_PICKED_MB * 1024 * 1024) {
    throw new ImageError(`That image is over ${MAX_PICKED_MB} MB. Choose a smaller one.`)
  }

  const bitmap = await createImageBitmap(picked).catch(() => {
    throw new ImageError('That image couldn’t be opened. Try another one.')
  })
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new ImageError('That image couldn’t be opened. Try another one.')
  // JPEG has no transparency; without this, see-through logos would turn black.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  for (const quality of QUALITIES) {
    // One at a time on purpose: the next quality is only needed if this one is too big.
    const blob = await toJpeg(canvas, quality)
    if (blob && blob.size <= MAX_UPLOAD_BYTES) {
      return {
        file: new File([blob], 'image.jpg', { type: 'image/jpeg' }),
        previewUrl: canvas.toDataURL('image/jpeg', quality),
      }
    }
  }
  throw new ImageError('That image is too detailed to upload. Choose a smaller one.')
}
