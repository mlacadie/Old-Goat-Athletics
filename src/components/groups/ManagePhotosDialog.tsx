'use client'

import { startTransition, useOptimistic, useState, useTransition } from 'react'
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Link as MuiLink,
  Stack,
  Typography,
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import Link from 'next/link'
import { removePhoto, reorderPhotos } from '../../app/groups/photoActions'
import { editGroupPath, MAX_GROUP_PHOTOS } from '../../data/groups'
import { MAX_PICKED_MB } from '../../data/images'
import { colors } from '../../theme'
import type { GroupPhoto } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import ImagePickButton from '../common/ImagePickButton'
import PhotoViewer from './PhotoViewer'
import { withGroupImage } from './groupImagePhoto'
import { panelButtonSx } from './styles'
import { usePhotoUploads } from './usePhotoUploads'

/** Asks before removing a photo. The page refreshes without it once the server saves. */
function RemovePhotoDialog({
  groupId,
  photoId,
  open,
  onClose,
}: {
  groupId: string
  photoId: string | undefined
  open: boolean
  onClose: () => void
}) {
  const [isPending, startRemoving] = useTransition()
  const [error, setError] = useState<string>()

  const close = () => {
    setError(undefined)
    onClose()
  }

  const confirm = () => {
    if (!photoId) return
    setError(undefined)
    startRemoving(async () => {
      try {
        await removePhoto(groupId, photoId)
        onClose()
      } catch {
        setError('Couldn’t remove this photo. It may be gone already; refresh the page to check.')
      }
    })
  }

  return (
    <ConfirmDialog
      open={open}
      title="Remove photo?"
      confirmLabel={isPending ? 'Removing…' : 'Remove'}
      pending={isPending}
      error={error}
      onConfirm={confirm}
      onClose={close}
    >
      It will be deleted for good.
    </ConfirmDialog>
  )
}

/** The tooltip on Add photos, on the Group page and in Manage photos. */
export const ADD_PHOTOS_HINT = `Give people a feel for your Group before they join. Add up to ${MAX_GROUP_PHOTOS} photos (JPG, PNG, or WebP, up to ${MAX_PICKED_MB} MB each). Everyone can see them.`

const controlSx = { width: 44, height: 44 } as const

/** Under each photo: move it earlier or later (Owner only), or remove it. */
function PhotoControls({
  number,
  isFirst,
  isLast,
  canArrange,
  onMove,
  onRemove,
}: {
  /** Where the photo is among everything the dialog shows, the Group image included. */
  number: number
  isFirst: boolean
  isLast: boolean
  canArrange: boolean
  onMove: (by: -1 | 1) => void
  onRemove: () => void
}) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'center' }}>
      {canArrange && (
        <>
          <IconButton
            aria-label={`Move photo ${number} earlier`}
            disabled={isFirst}
            onClick={() => onMove(-1)}
            sx={controlSx}
          >
            <ArrowBackIcon fontSize="small" />
          </IconButton>
          <IconButton aria-label={`Move photo ${number} later`} disabled={isLast} onClick={() => onMove(1)} sx={controlSx}>
            <ArrowForwardIcon fontSize="small" />
          </IconButton>
        </>
      )}
      <IconButton aria-label={`Remove photo ${number}`} color="error" onClick={onRemove} sx={controlSx}>
        <DeleteOutlinedIcon fontSize="small" />
      </IconButton>
    </Stack>
  )
}

/** A photo, cropped to fit, that opens large. */
function PhotoTile({ url, number, total, onOpen }: { url: string; number: number; total: number; onOpen: () => void }) {
  return (
    <ButtonBase
      aria-label={`Open photo ${number} of ${total}`}
      onClick={onOpen}
      sx={{
        display: 'block',
        width: '100%',
        aspectRatio: '4 / 3',
        borderRadius: '12px',
        overflow: 'hidden',
        bgcolor: '#eef1f5',
        '&.Mui-focusVisible': { outline: `3px solid ${colors.navy}`, outlineOffset: 2 },
      }}
    >
      <Box component="img" src={url} alt="" sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
    </ButtonBase>
  )
}

/**
 * Manage photos, opened from the Group gallery's button by the Owner and Site Admins: the Group image
 * first (changed in Edit Group, not here), then every gallery photo with controls to reorder (Owner
 * only) and remove it, and Add photos for the Owner. A photo opens large.
 */
export default function ManagePhotosDialog({
  groupId,
  groupName,
  groupImage,
  photos,
  canArrange,
  open,
  onClose,
}: {
  groupId: string
  groupName: string
  /** The Group image, shown first. It doesn't count toward MAX_GROUP_PHOTOS. */
  groupImage?: string
  photos: GroupPhoto[]
  /** The viewer is the Owner, so can add and reorder photos. Otherwise a Site Admin, who can only remove. */
  canArrange: boolean
  open: boolean
  onClose: () => void
}) {
  // Shows a new order right away; if saving fails, it goes back to the saved one.
  const [shown, showOrder] = useOptimistic(photos)
  const { upload, isUploading, error: uploadError } = usePhotoUploads(groupId, photos.length)
  const [orderError, setOrderError] = useState<string>()
  const [viewer, setViewer] = useState({ open: false, index: 0 })
  const [removing, setRemoving] = useState<{ open: boolean; photoId?: string }>({ open: false })

  const move = (index: number, by: -1 | 1) => {
    const next = [...shown]
    next.splice(index + by, 0, ...next.splice(index, 1))
    setOrderError(undefined)
    startTransition(async () => {
      showOrder(next)
      try {
        await reorderPhotos(
          groupId,
          next.map((photo) => photo.id),
        )
      } catch {
        setOrderError('Couldn’t save the new order. Please try again.')
      }
    })
  }

  const isFull = photos.length >= MAX_GROUP_PHOTOS
  const error = uploadError ?? orderError
  // The Group image comes first and opens in the viewer, but isn't moved or removed here.
  const viewed = withGroupImage(groupImage, shown)
  const offset = groupImage ? 1 : 0

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" aria-labelledby="manage-photos-title">
      <DialogTitle id="manage-photos-title">
        Photos
        <Box component="span" sx={{ ml: 1, color: 'text.secondary', fontSize: '1rem' }}>
          {photos.length} of {MAX_GROUP_PHOTOS}
        </Box>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}

          {viewed.length === 0 && <Typography sx={{ color: 'text.secondary' }}>No photos yet.</Typography>}

          {viewed.length > 0 && (
            <Box
              component="ul"
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' },
                gap: 2,
                listStyle: 'none',
                m: 0,
                p: 0,
              }}
            >
              {groupImage && (
                <li>
                  <PhotoTile url={groupImage} number={1} total={viewed.length} onOpen={() => setViewer({ open: true, index: 0 })} />
                  <Typography sx={{ minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: '0.85rem', color: 'text.secondary' }}>
                    <span>
                      Group image.{' '}
                      <MuiLink component={Link} href={editGroupPath(groupId)} sx={{ color: colors.navy }}>
                        Change it in Edit Group
                      </MuiLink>
                    </span>
                  </Typography>
                </li>
              )}
              {shown.map((photo, index) => (
                <li key={photo.id}>
                  <PhotoTile
                    url={photo.url}
                    number={index + offset + 1}
                    total={viewed.length}
                    onOpen={() => setViewer({ open: true, index: index + offset })}
                  />
                  <PhotoControls
                    number={index + offset + 1}
                    isFirst={index === 0}
                    isLast={index === shown.length - 1}
                    canArrange={canArrange}
                    onMove={(by) => move(index, by)}
                    onRemove={() => setRemoving({ open: true, photoId: photo.id })}
                  />
                </li>
              ))}
            </Box>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        {canArrange && !isFull && (
          <ImagePickButton
            label={isUploading ? 'Adding…' : 'Add photos'}
            hint={ADD_PHOTOS_HINT}
            multiple
            disabled={isUploading}
            onPick={upload}
            borderRadius={panelButtonSx.borderRadius}
          />
        )}
        <Button variant="contained" onClick={onClose} sx={panelButtonSx}>
          Done
        </Button>
      </DialogActions>

      <PhotoViewer
        photos={viewed}
        groupName={groupName}
        index={viewer.index}
        open={viewer.open}
        onMove={(index) => setViewer({ open: true, index })}
        onClose={() => setViewer({ ...viewer, open: false })}
      />
      <RemovePhotoDialog
        groupId={groupId}
        photoId={removing.photoId}
        open={removing.open}
        onClose={() => setRemoving({ ...removing, open: false })}
      />
    </Dialog>
  )
}
