'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useClerk } from '@clerk/nextjs'
import { Box, Button, Divider, Typography } from '@mui/material'
import PersonIcon from '@mui/icons-material/PersonOutlined'
import LockIcon from '@mui/icons-material/LockOutlined'
import GroupsIcon from '@mui/icons-material/GroupsOutlined'
import NotificationsIcon from '@mui/icons-material/NotificationsOutlined'
import LogoutIcon from '@mui/icons-material/Logout'
import { MY_GROUPS_PATH, NOTIFICATIONS_PATH, PROFILE_PATH, SECURITY_PATH } from '../../data/profile'
import { colors } from '../../theme'

const SECTIONS = [
  { label: 'Account', href: PROFILE_PATH, icon: <PersonIcon /> },
  { label: 'Sign-in & security', href: SECURITY_PATH, icon: <LockIcon /> },
  { label: 'My Groups', href: MY_GROUPS_PATH, icon: <GroupsIcon /> },
  { label: 'Notifications', href: NOTIFICATIONS_PATH, icon: <NotificationsIcon /> },
]

const linkSx = {
  justifyContent: 'flex-start',
  flexShrink: 0,
  gap: 1.5,
  minHeight: 48,
  px: 1.75,
  borderRadius: 3,
  fontSize: '0.95rem',
  whiteSpace: 'nowrap',
  '& svg': { fontSize: 20 },
} as const

/**
 * The Profile's frame: a heading, a side menu of its sections (a row of buttons that scrolls
 * sideways on phones), and the open section beside it.
 */
export default function ProfileShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { signOut } = useClerk()

  return (
    <Box component="section" sx={{ bgcolor: colors.bone, pt: { xs: 12, md: 16 }, pb: { xs: 8, md: 10 }, minHeight: '100vh' }}>
      <Box sx={{ maxWidth: 1080, mx: 'auto', px: { xs: 2, sm: 3 } }}>
        <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '2.75rem', md: '3.5rem' }, mb: { xs: 2, md: 3.5 } }}>
          Your Profile
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: 2, md: 3.5 }, alignItems: { md: 'flex-start' } }}>
          <Box
            component="nav"
            aria-label="Profile sections"
            sx={{
              display: 'flex',
              flexDirection: { xs: 'row', md: 'column' },
              gap: 0.5,
              width: { md: 250 },
              flexShrink: 0,
              overflowX: { xs: 'auto', md: 'visible' },
              mx: { xs: -2, sm: 0 },
              px: { xs: 2, sm: 0 },
              pb: { xs: 0.5, md: 0 },
            }}
          >
            {SECTIONS.map((section) => {
              const current = pathname === section.href
              return (
                <Button
                  key={section.href}
                  component={Link}
                  href={section.href}
                  aria-current={current ? 'page' : undefined}
                  startIcon={section.icon}
                  sx={{
                    ...linkSx,
                    fontWeight: current ? 700 : 600,
                    color: current ? '#fff' : colors.navyDarker,
                    bgcolor: current ? colors.navy : { xs: '#fff', md: 'transparent' },
                    '& .MuiButton-startIcon': { color: current ? colors.goldLight : colors.navy, m: 0 },
                    '&:hover': { bgcolor: current ? colors.navyDark : 'rgba(0,50,100,0.06)' },
                  }}
                >
                  {section.label}
                </Button>
              )
            })}
            <Divider sx={{ display: { xs: 'none', md: 'block' }, my: 1.25, mx: 1.75 }} />
            <Button
              onClick={() => void signOut({ redirectUrl: '/' })}
              startIcon={<LogoutIcon />}
              sx={{
                ...linkSx,
                display: { xs: 'none', md: 'flex' },
                fontWeight: 600,
                color: 'error.main',
                '& .MuiButton-startIcon': { m: 0 },
                '&:hover': { bgcolor: 'rgba(211,47,47,0.08)' },
              }}
            >
              Sign out
            </Button>
          </Box>
          <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2.5 }}>{children}</Box>
        </Box>
      </Box>
    </Box>
  )
}
