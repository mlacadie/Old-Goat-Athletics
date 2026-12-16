/** Length limits for an Announcement. The form shows them; the server enforces them. */
export const ANNOUNCEMENT_LIMITS = {
  title: 120,
  body: 5000,
} as const

/** What the Owner writes in an Announcement. */
export interface AnnouncementInput {
  title: string
  body: string
}

/** One message per field that needs fixing, plus `form` for anything else. */
export type AnnouncementFormErrors = Partial<Record<keyof AnnouncementInput | 'form', string>>

/** What the post and edit actions return: no errors when the Announcement was saved. */
export interface AnnouncementFormResult {
  errors: AnnouncementFormErrors
}

function text(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim() : ''
}

/** Reads and checks the Announcement form. */
export function parseAnnouncementForm(
  formData: FormData,
): { ok: true; announcement: AnnouncementInput } | { ok: false; errors: AnnouncementFormErrors } {
  const title = text(formData, 'title')
  // Windows line endings become plain ones, so lengths match what the User sees.
  const body = text(formData, 'body').replaceAll('\r\n', '\n')
  const errors: AnnouncementFormErrors = {}

  if (!title) errors.title = 'Add a title.'
  else if (title.length > ANNOUNCEMENT_LIMITS.title) errors.title = `Keep the title to ${ANNOUNCEMENT_LIMITS.title} characters or fewer.`

  if (!body) errors.body = 'Write a message.'
  else if (body.length > ANNOUNCEMENT_LIMITS.body) errors.body = `Keep the message to ${ANNOUNCEMENT_LIMITS.body} characters or fewer.`

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, announcement: { title, body } }
}
