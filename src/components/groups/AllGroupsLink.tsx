'use client'

import Link from 'next/link'
import { Box } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { colors } from '../../theme'

/**
 * "All Groups" at the top of the Group page's hero. A client component because it hands Next's
 * `Link` to MUI's Box as its `component`, which a server component can't pass to a client one.
 */
export default function AllGroupsLink() {
  return (
    <Box
      component={Link}
      href="/groups"
      sx={{
        alignSelf: 'flex-start',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        minHeight: 44,
        color: 'rgba(246,244,239,0.75)',
        fontSize: '0.9rem',
        fontWeight: 500,
        textDecoration: 'none',
        '&:hover': { color: '#fff' },
        '&:focus-visible': { outline: `2px solid ${colors.goldLight}`, outlineOffset: 2, borderRadius: '4px' },
      }}
    >
      <ArrowBackIcon sx={{ fontSize: 18 }} />
      All Groups
    </Box>
  )
}
