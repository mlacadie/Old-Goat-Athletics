import { Chip, Stack, Typography } from '@mui/material'
import StarIcon from '@mui/icons-material/Star'
import { colors } from '../../theme'

/**
 * Marks a Group the viewer owns. `light` is the small badge on a Group card; `dark` is a quiet line
 * on the Group page's hero next to Edit Group, so it doesn't read as a button.
 */
export default function YourGroupChip({ tone }: { tone: 'light' | 'dark' }) {
  return tone === 'light' ? (
    <Chip
      icon={<StarIcon />}
      label="Your Group"
      size="small"
      sx={{ bgcolor: colors.navy, color: '#fff', fontWeight: 700, '& .MuiChip-icon': { color: colors.goldLight } }}
    />
  ) : (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'rgba(246,244,239,0.8)' }}>
      <StarIcon aria-hidden="true" sx={{ fontSize: 18, color: colors.goldLight }} />
      <Typography sx={{ fontSize: '0.95rem' }}>Your Group</Typography>
    </Stack>
  )
}
