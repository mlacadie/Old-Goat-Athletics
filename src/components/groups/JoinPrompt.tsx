import { Box, Typography } from '@mui/material'
import { colors } from '../../theme'
import JoinButton from './JoinButton'
import { panelSx } from './styles'

/**
 * Shown to Visitors and Users who haven't joined, in place of the whole members-only area: what
 * Members get, and a button to join (or sign in first).
 */
export default function JoinPrompt({ groupId, status }: { groupId: string; status: 'visitor' | 'user' }) {
  return (
    <Box
      component="section"
      aria-labelledby="join-prompt-heading"
      sx={{
        ...panelSx,
        px: { xs: 3, md: 5 },
        py: { xs: 4, md: 6 },
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 2,
      }}
    >
      <Typography sx={{ color: 'text.secondary', fontSize: '0.95rem' }}>Members only</Typography>
      <Typography
        id="join-prompt-heading"
        variant="h2"
        sx={{ fontSize: { xs: '2.25rem', md: '3rem' }, lineHeight: 1, color: colors.navyDarker }}
      >
        See what&rsquo;s next, and who&rsquo;s going
      </Typography>
      <Typography sx={{ color: 'text.secondary', lineHeight: 1.65, maxWidth: 560 }}>
        {status === 'visitor'
          ? 'Sign in and join to see the Group’s next two weeks, upcoming Events, Announcements, and Members. Joining also turns on email Notifications when the Group posts.'
          : 'Join to see the Group’s next two weeks, upcoming Events, Announcements, and Members. Joining also turns on email Notifications when the Group posts.'}
      </Typography>
      <Box sx={{ mt: 1 }}>
        <JoinButton groupId={groupId} status={status} tone="prompt" />
      </Box>
    </Box>
  )
}
