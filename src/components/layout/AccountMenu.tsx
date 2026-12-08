'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useClerk, useUser } from '@clerk/nextjs'
import { Box, Divider, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Typography } from '@mui/material'
import PersonIcon from '@mui/icons-material/PersonOutlined'
import GroupsIcon from '@mui/icons-material/GroupsOutlined'
import NotificationsIcon from '@mui/icons-material/NotificationsOutlined'
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import LogoutIcon from '@mui/icons-material/Logout'
import UserAvatar from '../account/UserAvatar'
import { ADMIN_PATH } from '../../data/navLinks'
import { MY_GROUPS_PATH, NOTIFICATIONS_PATH, PROFILE_PATH } from '../../data/profile'
import { getDisplayName } from '../../lib/displayName'
import { colors } from '../../theme'

const MENU_ID = 'account-menu'

const itemSx = { minHeight: 44, borderRadius: 2, mx: 1, fontWeight: 600, fontSize: '0.9rem' }
const iconSx = { color: colors.navy, minWidth: 36 }

function MenuLink({ href, icon, label, onClose }: { href: string; icon: ReactNode; label: string; onClose: () => void }) {
  return (
    <MenuItem component={Link} href={href} onClick={onClose} sx={itemSx}>
      <ListItemIcon sx={iconSx}>{icon}</ListItemIcon>
      <ListItemText primary={label} slotProps={{ primary: { sx: { fontWeight: 600, fontSize: '0.9rem' } } }} />
    </MenuItem>
  )
}

/** The signed-in User's avatar menu in the Header: Profile, My Groups, Notifications, Admin for Site Admins, and Sign out. */
export default function AccountMenu({ showAdmin }: { showAdmin: boolean }) {
  const { user } = useUser()
  const { signOut } = useClerk()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const open = anchor !== null
  const close = () => setAnchor(null)
  const displayName = getDisplayName(user?.firstName ?? null, user?.lastName ?? null)
  const email = user?.primaryEmailAddress?.emailAddress

  return (
    <>
      <IconButton
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-label="Account menu"
        aria-controls={open ? MENU_ID : undefined}
        aria-haspopup="true"
        aria-expanded={open}
        sx={{ p: 0.25, border: `2px solid ${open ? colors.goldLight : 'transparent'}`, '&:hover': { borderColor: colors.goldLight } }}
      >
        <UserAvatar size={40} />
      </IconButton>
      <Menu
        id={MENU_ID}
        anchorEl={anchor}
        open={open}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: { mt: 1, width: 300, maxWidth: 'calc(100vw - 32px)', borderRadius: 3.5, boxShadow: '0 12px 40px rgba(0,20,42,0.18)' },
          },
          list: { sx: { py: 1 } },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, pt: 1, pb: 1.75 }}>
          <UserAvatar size={44} />
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700, fontSize: '0.95rem' }} noWrap>
              {displayName}
            </Typography>
            {email && (
              <Typography sx={{ color: 'text.secondary', fontSize: '0.8rem' }} noWrap>
                {email}
              </Typography>
            )}
          </Box>
        </Box>
        <Divider sx={{ mx: 1.5, mb: 0.75 }} />
        <MenuLink href={PROFILE_PATH} icon={<PersonIcon />} label="Profile" onClose={close} />
        <MenuLink href={MY_GROUPS_PATH} icon={<GroupsIcon />} label="My Groups" onClose={close} />
        <MenuLink href={NOTIFICATIONS_PATH} icon={<NotificationsIcon />} label="Notifications" onClose={close} />
        {showAdmin && <MenuLink href={ADMIN_PATH} icon={<AdminPanelSettingsIcon />} label="Admin" onClose={close} />}
        <Divider sx={{ mx: 1.5, my: 0.75 }} />
        <MenuItem
          onClick={() => {
            close()
            void signOut({ redirectUrl: '/' })
          }}
          sx={{ ...itemSx, color: 'error.main', '&:hover': { bgcolor: 'rgba(211,47,47,0.08)' } }}
        >
          <ListItemIcon sx={{ ...iconSx, color: 'error.main' }}>
            <LogoutIcon />
          </ListItemIcon>
          <ListItemText primary="Sign out" slotProps={{ primary: { sx: { fontWeight: 600, fontSize: '0.9rem' } } }} />
        </MenuItem>
      </Menu>
    </>
  )
}
