'use client'

import type { KeyboardEvent } from 'react'
import { Box, Dialog, IconButton, Stack, Typography } from '@mui/material'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import CloseIcon from '@mui/icons-material/Close'
import { colors } from '../../theme'
import type { GroupPhoto } from '../../types/group'

const buttonSx = { width: 44, height: 44, color: '#fff', '&.Mui-disabled': { color: 'rgba(255,255,255,0.3)' } } as const

/**
 * One Group gallery photo, large and uncropped, with Previous and Next (or the arrow keys). `index`
 * stays set after `open` turns false, so the photo is still there while the dialog fades out.
 */
export default function PhotoViewer({
  photos,
  groupName,
  index,
  open,
  onMove,
  onClose,
}: {
  photos: GroupPhoto[]
  groupName: string
  index: number
  open: boolean
  onMove: (index: number) => void
  onClose: () => void
}) {
  const photo = photos[index]
  const hasPrevious = index > 0
  const hasNext = index < photos.length - 1

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft' && hasPrevious) onMove(index - 1)
    if (event.key === 'ArrowRight' && hasNext) onMove(index + 1)
  }

  return (
    <Dialog
      open={open && photo !== undefined}
      onClose={onClose}
      onKeyDown={handleKeyDown}
      maxWidth="lg"
      fullWidth
      aria-label={`Photos of ${groupName}`}
      slotProps={{ paper: { sx: { bgcolor: colors.navyDarker, color: '#fff' } } }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', p: 1 }}>
        <IconButton aria-label="Previous photo" disabled={!hasPrevious} onClick={() => onMove(index - 1)} sx={buttonSx}>
          <ChevronLeftIcon />
        </IconButton>
        <Typography aria-live="polite" sx={{ fontSize: '0.9rem', px: 1 }}>
          {index + 1} of {photos.length}
        </Typography>
        <IconButton aria-label="Next photo" disabled={!hasNext} onClick={() => onMove(index + 1)} sx={buttonSx}>
          <ChevronRightIcon />
        </IconButton>
        <IconButton aria-label="Close" onClick={onClose} sx={{ ...buttonSx, ml: 'auto' }}>
          <CloseIcon />
        </IconButton>
      </Stack>
      {photo && (
        <Box
          component="img"
          src={photo.url}
          alt={`${groupName}, photo ${index + 1}`}
          sx={{ display: 'block', width: '100%', height: { xs: '60vh', md: '75vh' }, minHeight: 0, objectFit: 'contain' }}
        />
      )}
    </Dialog>
  )
}
