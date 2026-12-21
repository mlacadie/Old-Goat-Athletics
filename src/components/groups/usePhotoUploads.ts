'use client'

import { useState, useTransition } from 'react'
import { addPhoto } from '../../app/groups/photoActions'
import { MAX_GROUP_PHOTOS } from '../../data/groups'
import { IMAGE_MAX_SIDE } from '../../data/images'
import { ImageError, shrinkImage } from '../../lib/shrinkImage'

/** A photo ready to upload, or why it can't be. */
type Prepared = { file: File } | { error: string }

const FAILED = 'Something went wrong adding a photo. Please try again.'

async function prepare(picked: File): Promise<Prepared> {
  try {
    return { file: (await shrinkImage(picked, IMAGE_MAX_SIDE)).file }
  } catch (caught) {
    return { error: caught instanceof ImageError ? caught.message : FAILED }
  }
}

/** Uploads one photo. Returns why it couldn't, if it couldn't. */
async function send(groupId: string, photo: Prepared): Promise<string | undefined> {
  if ('error' in photo) return photo.error
  const formData = new FormData()
  formData.set('photo', photo.file)
  try {
    return (await addPhoto(groupId, formData)).error
  } catch {
    return FAILED
  }
}

/** Adds picked photos to a Group gallery that has `count` already, in the order they were picked. */
export function usePhotoUploads(groupId: string, count: number) {
  const [error, setError] = useState<string>()
  const [isUploading, startUploading] = useTransition()

  const upload = (picked: File[]) => {
    const room = MAX_GROUP_PHOTOS - count
    setError(undefined)
    startUploading(async () => {
      const prepared = await Promise.all(picked.slice(0, room).map(prepare))
      // Next.js runs a page's server actions one at a time, in the order they're called, so the
      // photos keep their order.
      const problems = await Promise.all(prepared.map((photo) => send(groupId, photo)))
      const tooMany =
        picked.length > room ? `A Group can have up to ${MAX_GROUP_PHOTOS} photos, so some weren’t added.` : undefined
      setError(problems.find((problem) => problem !== undefined) ?? tooMany)
    })
  }

  return { upload, isUploading, error }
}
