import type { GroupPhoto } from '../../types/group'

/**
 * The Group gallery as people see it: the Group image first, when there is one, then the gallery's
 * photos. The Group image isn't a gallery photo (it's changed in Edit Group), so it gets a made-up id.
 */
export function withGroupImage(groupImage: string | undefined, photos: GroupPhoto[]): GroupPhoto[] {
  return groupImage ? [{ id: 'group-image', url: groupImage }, ...photos] : photos
}
