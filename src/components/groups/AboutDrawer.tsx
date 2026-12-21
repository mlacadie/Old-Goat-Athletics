'use client'

import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { Box, Collapse, IconButton, Tooltip, useMediaQuery } from '@mui/material'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import { colors } from '../../theme'
import { hairline } from './styles'

/**
 * The Group page's white About row (description, tags, Group links, Group gallery), which slides up
 * out of the way like a drawer. A chevron under it hides it, and brings it back. Open on every visit.
 */
export default function AboutDrawer({ groupName, children }: { groupName: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  const contentId = useId()
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const label = open ? 'Hide About' : 'Show About'

  return (
    <Box component="section" aria-label={`About ${groupName}`} sx={{ bgcolor: '#fff', borderBottom: hairline }}>
      <Collapse in={open} id={contentId} timeout={reduceMotion ? 0 : 'auto'}>
        {children}
      </Collapse>
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <Tooltip title={label}>
          <IconButton
            aria-label={label}
            aria-expanded={open}
            aria-controls={contentId}
            onClick={() => setOpen(!open)}
            sx={{
              width: 44,
              height: 44,
              color: 'text.secondary',
              '&:hover': { color: colors.navy },
              '&.Mui-focusVisible': { outline: `2px solid ${colors.navy}` },
            }}
          >
            {open ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  )
}
