'use client'

import { useId } from 'react'
import type { ChangeEvent } from 'react'
import { Box, Button, Tooltip } from '@mui/material'
import { visuallyHidden } from '@mui/utils'
import { colors } from '../../theme'
import { IMAGE_ACCEPT } from '../../data/images'

/** An outlined button that opens the file picker for a JPG, PNG, or WebP (or several, with `multiple`). */
export default function ImagePickButton({
  label,
  ariaLabel,
  hint,
  multiple = false,
  disabled,
  onPick,
  borderRadius,
}: {
  label: string
  /** When the label alone doesn't say what is picked. */
  ariaLabel?: string
  /** Shown in a tooltip, and read out with the button, e.g. which files can be picked. */
  hint?: string
  multiple?: boolean
  disabled: boolean
  /** At least one file. */
  onPick: (files: File[]) => void
  /** The site's pill shape unless set, e.g. on the Group page. */
  borderRadius?: string
}) {
  const hintId = useId()

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])]
    // Lets the same file be picked again after removing it.
    event.target.value = ''
    if (files.length > 0) onPick(files)
  }

  return (
    // No tooltip while disabled: a disabled button can't show one.
    <Tooltip title={disabled ? '' : (hint ?? '')} describeChild>
      <Button
        component="label"
        variant="outlined"
        disabled={disabled}
        sx={{
          color: colors.navy,
          borderColor: colors.navy,
          borderRadius,
          minHeight: 44,
          '&:focus-within': { outline: `2px solid ${colors.navy}`, outlineOffset: 2 },
        }}
      >
        {label}
        {hint && (
          <Box component="span" id={hintId} sx={visuallyHidden}>
            {hint}
          </Box>
        )}
        <Box
          component="input"
          type="file"
          accept={IMAGE_ACCEPT}
          multiple={multiple}
          aria-label={ariaLabel ?? label}
          aria-describedby={hint ? hintId : undefined}
          disabled={disabled}
          onChange={handleChange}
          // Hidden from sight only, so the keyboard can still reach it.
          sx={{ position: 'absolute', inset: 0, width: '100%', opacity: 0, pointerEvents: 'none' }}
        />
      </Button>
    </Tooltip>
  )
}
