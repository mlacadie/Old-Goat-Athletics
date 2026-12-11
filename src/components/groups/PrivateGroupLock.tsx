import { Stack, Typography } from '@mui/material'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { colors } from '../../theme'
import type { PrivateGroupAccess } from '../../types/group'
import PrivateJoinButton from './PrivateJoinButton'

/** A line under the heading, only when there's something to explain. */
function lockNote(groupName: string, access: PrivateGroupAccess): string | null {
  if (access.invite) return `You’ve been invited to join ${groupName}.`
  if (access.inviteExpired) return 'This invite link no longer works. Ask the Owner for a new one, or request to join.'
  if (access.requested) return 'Request sent. You’ll see everything here once the Owner approves it.'
  return null
}

/**
 * What a private Group's page shows below its About row to anyone who isn't a Member: a big lock,
 * "This is a private Group", and Request to join (or Accept invite from an invite link). Nothing
 * else about the Group: no locked placeholders of its cards.
 */
export default function PrivateGroupLock({
  groupId,
  groupName,
  signedIn,
  access,
}: {
  groupId: string
  groupName: string
  signedIn: boolean
  access: PrivateGroupAccess
}) {
  const note = lockNote(groupName, access)

  return (
    <Stack
      component="section"
      aria-labelledby="private-group-heading"
      spacing={2}
      sx={{ alignItems: 'center', textAlign: 'center', py: { xs: 6, md: 9 } }}
    >
      <LockOutlinedIcon aria-hidden="true" sx={{ fontSize: { xs: 88, md: 112 }, color: colors.navy }} />
      <Typography
        id="private-group-heading"
        variant="h2"
        sx={{ fontSize: { xs: '2rem', md: '2.4rem' }, lineHeight: 1, color: colors.navyDarker }}
      >
        This is a private Group
      </Typography>
      {note && <Typography sx={{ color: 'text.secondary', lineHeight: 1.65, maxWidth: 460 }}>{note}</Typography>}
      <Stack sx={{ pt: 1 }}>
        <PrivateJoinButton groupId={groupId} signedIn={signedIn} access={access} tone="prompt" />
      </Stack>
    </Stack>
  )
}
