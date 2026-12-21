/** Checks for values server actions get from the browser, which may send anything. */

/** Announcement, Event, and photo ids are UUIDs; anything else can't be one, so it's refused before the database sees it. */
export function isUuid(value: string): boolean {
  return /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(value)
}

/** Throws "Bad request." unless every value is text (a Group or post id from the browser). */
export function assertText(...values: unknown[]): void {
  if (values.some((value) => typeof value !== 'string')) throw new Error('Bad request.')
}
