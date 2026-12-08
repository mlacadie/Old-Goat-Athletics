'use client'

import { Avatar, Skeleton } from '@mui/material'
import { useUser } from '@clerk/nextjs'
import { getDisplayName, getInitials } from '../../lib/displayName'
import { colors } from '../../theme'

/**
 * The signed-in User's profile photo, or their initials if they haven't added one. A plain circle
 * while Clerk loads, so it never flashes the "Old Goat" initials. Decorative: label the control around it.
 */
export default function UserAvatar({ size }: { size: number }) {
  const { user } = useUser()

  if (!user) {
    return <Skeleton variant="circular" width={size} height={size} sx={{ bgcolor: 'rgba(157,157,157,0.35)' }} />
  }

  return (
    <Avatar
      aria-hidden="true"
      src={user.hasImage ? user.imageUrl : undefined}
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
      {getInitials(getDisplayName(user.firstName, user.lastName))}
    </Avatar>
  )
}
