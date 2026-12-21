'use client'

import { useState, type ChangeEvent, type TransitionStartFunction } from 'react'
import { Alert, Box, Button, Stack, Typography } from '@mui/material'
import { colors } from '../../theme'
import { GROUP_IMAGE_MAX_SIDE, IMAGE_ACCEPT, MAX_PICKED_MB } from '../../data/images'
import { ImageError, shrinkImage, type ShrunkImage } from '../../lib/shrinkImage'
import { sectionLabelSx } from './styles'

/** What the User chose since opening the form: a new image, null to remove it, or undefined for no change. */
export type ImageChoice = ShrunkImage | null | undefined

/**
 * Picks, replaces, or removes the Group image in the Add / Edit Group form. Nothing
 * is uploaded until the form is saved. The picked file is shrunk in the form's `startPreparing`
 * transition, so the form can disable Save until it's ready.
 */
export default function GroupImageField({
  savedUrl,
  choice,
  onChoose,
  disabled,
  startPreparing,
  error,
}: {
  savedUrl?: string
  choice: ImageChoice
  onChoose: (choice: ImageChoice) => void
  disabled: boolean
  startPreparing: TransitionStartFunction
  /** From the server, after a failed save. */
  error?: string
}) {
  const [pickError, setPickError] = useState<string>()
  const shownUrl = choice === undefined ? savedUrl : choice?.previewUrl
  const shownError = pickError ?? error

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Lets the same file be picked again after removing it.
    event.target.value = ''
    if (!file) return
    setPickError(undefined)
    startPreparing(async () => {
      try {
        onChoose(await shrinkImage(file, GROUP_IMAGE_MAX_SIDE))
      } catch (caught) {
        setPickError(caught instanceof ImageError ? caught.message : 'That image couldn’t be used. Try another one.')
      }
    })
  }

  const remove = () => {
    setPickError(undefined)
    onChoose(savedUrl ? null : undefined)
  }

  return (
    <Stack spacing={2}>
      <Box>
        <Typography sx={sectionLabelSx}>Group image</Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: '0.9rem', mt: 0.5 }}>
          Optional. A photo or logo for your Group card and the top of your Group page. JPG, PNG, or WebP, up to{' '}
          {MAX_PICKED_MB} MB, cropped from the center to fit. Everyone can see it.
        </Typography>
      </Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} sx={{ alignItems: { sm: 'center' } }}>
        <Box
          sx={{
            flexShrink: 0,
            width: 200,
            height: 112,
            borderRadius: 2,
            overflow: 'hidden',
            bgcolor: '#eef1f5',
            border: `1px solid ${colors.grayLight}`,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {shownUrl ? (
            <Box
              component="img"
              src={shownUrl}
              alt="Group image preview"
              sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <Typography sx={{ color: 'text.secondary', fontSize: '0.9rem' }}>None yet</Typography>
          )}
        </Box>
        <Stack direction="row" spacing={1}>
          <Button
            component="label"
            variant="outlined"
            disabled={disabled}
            sx={{
              color: colors.navy,
              borderColor: colors.navy,
              minHeight: 44,
              '&:focus-within': { outline: `2px solid ${colors.navy}`, outlineOffset: 2 },
            }}
          >
            {shownUrl ? 'Replace' : 'Upload'}
            <Box
              component="input"
              type="file"
              accept={IMAGE_ACCEPT}
              aria-label={`${shownUrl ? 'Replace' : 'Upload'} Group image`}
              disabled={disabled}
              onChange={handleFile}
              // Hidden from sight only, so the keyboard can still reach it.
              sx={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
            />
          </Button>
          {shownUrl && (
            <Button
              onClick={remove}
              disabled={disabled}
              aria-label="Remove Group image"
              sx={{ color: 'text.secondary', minHeight: 44 }}
            >
              Remove
            </Button>
          )}
        </Stack>
      </Stack>
      {shownError && <Alert severity="error">{shownError}</Alert>}
    </Stack>
  )
}
