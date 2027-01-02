/** The `source` of a Notification telling an Owner that this User asked to join their private Group. */
export function joinRequestSource(requesterId: string): string {
  return `join-request:${requesterId}`
}
