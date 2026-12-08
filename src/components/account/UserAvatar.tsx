'use client'

import { Avatar } from '@mui/material'
import { useUser } from '@clerk/nextjs'
import { getDisplayName, getInitials } from '../../lib/displayName'
import { colors } from '../../theme'

/** The signed-in User's profile photo, or their initials if they haven't added one. Decorative: label the control around it. */
export default function UserAvatar({ size }: { size: number }) {
  const { user } = useUser()
  const initials = getInitials(getDisplayName(user?.firstName ?? null, user?.lastName ?? null))

  return (
    <Avatar
      aria-hidden="true"
      src={user?.hasImage ? user.imageUrl : undefined}
      alt=""
      sx={{
        width: size,
        height: size,
        bgcolor: colors.navy,
        color: '#fff',
        fontWeight: 700,
        fontSize: size * 0.36,
      }}
    >
      {initials}
    </Avatar>
  )
}
