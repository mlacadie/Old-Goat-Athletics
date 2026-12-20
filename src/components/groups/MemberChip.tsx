import { Chip, Stack, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import { colors } from '../../theme'

/**
 * Marks a Group the viewer has joined. `light` is the small badge on a Group card; `dark` is a quiet
 * line on the Group page's hero next to Leave, so it doesn't read as a button.
 */
export default function MemberChip({ tone }: { tone: 'light' | 'dark' }) {
  return tone === 'light' ? (
    <Chip
      icon={<CheckIcon />}
      label="Member"
      size="small"
      sx={{ bgcolor: colors.navy, color: '#fff', fontWeight: 700, '& .MuiChip-icon': { color: '#fff' } }}
    />
  ) : (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'rgba(246,244,239,0.8)' }}>
      <CheckIcon aria-hidden="true" sx={{ fontSize: 18, color: colors.goldLight }} />
      <Typography sx={{ fontSize: '0.95rem' }}>You&rsquo;re a Member</Typography>
    </Stack>
  )
}
