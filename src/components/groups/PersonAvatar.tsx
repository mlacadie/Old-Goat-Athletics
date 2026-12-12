import { Avatar } from '@mui/material'
import { colors } from '../../theme'

/** Avatar colors, taken in turn so neighbors differ. Each pair passes 4.5:1 contrast. */
const AVATAR_COLORS = [
  { bgcolor: colors.navy, color: '#fff' },
  { bgcolor: colors.gold, color: colors.navyDarker },
  { bgcolor: '#dfe6ee', color: colors.navy },
  { bgcolor: '#f6ecd6', color: '#6b4d0c' },
] as const

/**
 * A User's profile photo, or their initials, in the Members list and the Requests to join list.
 * `index` picks the color, so neighbors in a list differ. Decorative: the name is always next to it.
 */
export default function PersonAvatar({
  imageUrl,
  initials,
  index = 0,
}: {
  imageUrl: string | null
  initials: string
  index?: number
}) {
  return (
    <Avatar
      aria-hidden="true"
      src={imageUrl ?? undefined}
      alt=""
      sx={{ ...AVATAR_COLORS[index % AVATAR_COLORS.length], width: 40, height: 40, fontSize: '0.82rem', fontWeight: 700 }}
    >
      {initials}
    </Avatar>
  )
}
