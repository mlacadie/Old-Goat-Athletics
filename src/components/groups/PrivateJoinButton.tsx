import type { PrivateGroupAccess } from '../../types/group'
import AcceptInviteButton from './AcceptInviteButton'
import JoinRequestButton from './JoinRequestButton'

/**
 * How someone who isn't a Member gets into a private Group, on its hero (`hero`) or lock
 * (`prompt`): Accept invite when they opened a working invite link, otherwise Request to join.
 */
export default function PrivateJoinButton({
  groupId,
  signedIn,
  access,
  tone,
}: {
  groupId: string
  signedIn: boolean
  access: PrivateGroupAccess
  tone: 'hero' | 'prompt'
}) {
  if (access.invite) {
    return <AcceptInviteButton groupId={groupId} invite={access.invite} signedIn={signedIn} tone={tone} />
  }
  return <JoinRequestButton signedIn={signedIn} tone={tone} />
}
