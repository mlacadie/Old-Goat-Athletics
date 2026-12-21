'use client'

import { startTransition, useOptimistic, useState, useTransition } from 'react'
import { Alert, Box, Button, ButtonBase, Container, IconButton, Stack, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { removePhoto, reorderPhotos } from '../../app/groups/photoActions'
import { MAX_GROUP_PHOTOS } from '../../data/groups'
import { MAX_PICKED_MB } from '../../data/images'
import { colors } from '../../theme'
import type { GroupPhoto } from '../../types/group'
import ConfirmDialog from '../common/ConfirmDialog'
import ImagePickButton from '../common/ImagePickButton'
import PhotoViewer from './PhotoViewer'
import { hairline, panelButtonSx, panelHeadingSx } from './styles'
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

const controlSx = { width: 44, height: 44 } as const

/** Under a photo while editing: move it earlier or later (Owner only), or remove it. */
function PhotoControls({
  number,
  isLast,
  canArrange,
  onMove,
  onRemove,
}: {
  number: number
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
            disabled={number === 1}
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

/**
 * The Group gallery: a grid of the Group's photos, seen by everyone who can see the Group page, each
 * opening large. The Owner can add photos, and Edit photos shows controls to reorder and remove them;
 * Site Admins can only remove. With no photos it shows only to the Owner, asking for some.
 */
export default function GroupGallery({
  groupId,
  groupName,
  photos,
  canArrange,
  canRemove,
}: {
  groupId: string
  groupName: string
  photos: GroupPhoto[]
  /** The viewer is the Owner, so can add and reorder photos. */
  canArrange: boolean
  /** The viewer is the Owner or a Site Admin. */
  canRemove: boolean
}) {
  // Shows a new order right away; if saving fails, it goes back to the saved one.
  const [shown, showOrder] = useOptimistic(photos)
  const { upload, isUploading, error: uploadError } = usePhotoUploads(groupId, photos.length)
  const [orderError, setOrderError] = useState<string>()
  const [editing, setEditing] = useState(false)
  const [viewer, setViewer] = useState({ open: false, index: 0 })
  const [removing, setRemoving] = useState<{ open: boolean; photoId?: string }>({ open: false })

  if (photos.length === 0 && !canArrange) return null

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

  return (
    <Box component="section" aria-labelledby="photos-heading" sx={{ bgcolor: '#fff', borderBottom: hairline }}>
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 5 } }}>
        <Stack spacing={2}>
          <Stack direction="row" useFlexGap spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', minHeight: 44 }}>
            <Typography id="photos-heading" component="h2" sx={{ ...panelHeadingSx, flexGrow: 1 }}>
              Photos
              {canArrange && (
                <Box component="span" sx={{ ml: 1, color: 'text.secondary' }}>
                  {photos.length} of {MAX_GROUP_PHOTOS}
                </Box>
              )}
            </Typography>
            {canRemove && photos.length > 0 && (
              <Button onClick={() => setEditing(!editing)} sx={panelButtonSx}>
                {editing ? 'Done' : 'Edit photos'}
              </Button>
            )}
            {canArrange && !isFull && (
              <ImagePickButton
                label={isUploading ? 'Adding…' : 'Add photos'}
                multiple
                disabled={isUploading}
                onPick={upload}
                borderRadius={panelButtonSx.borderRadius}
              />
            )}
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}

          {photos.length === 0 && (
            <Typography sx={{ color: 'text.secondary' }}>
              Give people a feel for your Group before they join. Add up to {MAX_GROUP_PHOTOS} photos (JPG, PNG, or WebP,
              up to {MAX_PICKED_MB} MB each). Everyone can see them.
            </Typography>
          )}

          {photos.length > 0 && (
            <Box
              component="ul"
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
                gap: { xs: 1.5, md: 2 },
                listStyle: 'none',
                m: 0,
                p: 0,
              }}
            >
              {shown.map((photo, index) => (
                <li key={photo.id}>
                  <ButtonBase
                    aria-label={`Open photo ${index + 1} of ${shown.length}`}
                    onClick={() => setViewer({ open: true, index })}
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
                    <Box
                      component="img"
                      src={photo.url}
                      alt=""
                      loading="lazy"
                      sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </ButtonBase>
                  {editing && canRemove && (
                    <PhotoControls
                      number={index + 1}
                      isLast={index === shown.length - 1}
                      canArrange={canArrange}
                      onMove={(by) => move(index, by)}
                      onRemove={() => setRemoving({ open: true, photoId: photo.id })}
                    />
                  )}
                </li>
              ))}
            </Box>
          )}
        </Stack>
      </Container>

      <PhotoViewer
        photos={shown}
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
    </Box>
  )
}
