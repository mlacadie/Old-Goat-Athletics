/** Announcement and Event ids are UUIDs; anything else can't be one, so it's refused before the database sees it. */
export function isUuid(value: string): boolean {
  return /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(value)
}
