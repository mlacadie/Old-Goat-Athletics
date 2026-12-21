/** Shown on the Group card when a Group has no Group image of its own. */
export const DEFAULT_GROUP_IMAGE = '/logos/OGTC_OGoatG_KC.svg'

/** The most links a Group page shows. Group Owners add them when they add or edit a Group. */
export const MAX_GROUP_LINKS = 3

/** Where the Add a Group form lives. Visitors are sent to sign in first. */
export const ADD_GROUP_PATH = '/groups/new'

/** A Group's Group page. */
export function groupPath(groupId: string): string {
  return `/groups/${groupId}`
}

/**
 * A private Group's invite link: its Group page with the invite token, which offers Accept invite
 * to anyone who opens it.
 */
export function invitePath(groupId: string, token: string): string {
  return `${groupPath(groupId)}?invite=${encodeURIComponent(token)}`
}

/** The Group Owner's Edit Group form. */
export function editGroupPath(groupId: string): string {
  return `${groupPath(groupId)}/edit`
}

/** The most photos a Group gallery holds. */
export const MAX_GROUP_PHOTOS = 6
