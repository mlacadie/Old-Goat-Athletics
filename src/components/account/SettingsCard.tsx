import type { ReactNode } from 'react'
import { Box, Typography } from '@mui/material'

/** One white card of settings on the Profile, with a heading and an optional line explaining it. */
export default function SettingsCard({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <Box
      component="section"
      sx={{ bgcolor: '#fff', borderRadius: 4, p: { xs: 2.5, sm: 3.5 }, boxShadow: '0 1px 3px rgba(0,20,42,0.06)' }}
    >
      <Typography variant="h6" component="h2" sx={{ mb: description ? 0.5 : 2 }}>
        {title}
      </Typography>
      {description && <Typography sx={{ color: 'text.secondary', fontSize: '0.9rem', mb: 2.5 }}>{description}</Typography>}
      {children}
    </Box>
  )
}
