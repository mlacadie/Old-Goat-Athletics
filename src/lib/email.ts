import 'server-only'

/** Sends email through Resend (https://resend.com/docs/api-reference/emails/send-batch-emails). */

/** The most emails Resend takes in one request. */
export const MAX_EMAILS_PER_BATCH = 100

const BATCH_URL = 'https://api.resend.com/emails/batch'

/** How long to wait before each new try when Resend is busy or can't be reached. */
const RETRY_DELAYS_MS = [1000, 4000]

const REQUEST_TIMEOUT_MS = 20_000

export interface EmailConfig {
  apiKey: string
  from: string
  /** When set, every email goes to this address instead of to Users. */
  testTo?: string
  /** Which kind of site is sending: `production`, `preview`, or `development`. */
  environment: string
}

/**
 * How to send email, or null when this site shouldn't send any. Only the live site ever emails
 * Users: previews have a copy of its real accounts, so there (and locally) NOTIFICATIONS_TEST_EMAIL
 * must be set, and gets every email.
 */
export function getEmailConfig(): EmailConfig | null {
  const { RESEND_API_KEY: apiKey, EMAIL_FROM, NOTIFICATIONS_TEST_EMAIL, VERCEL_ENV } = process.env
  const testTo = NOTIFICATIONS_TEST_EMAIL || undefined
  // Resend's own address needs no domain, but only delivers to the Resend account's own email.
  const from = EMAIL_FROM || (testTo && 'Old Goat Athletics <onboarding@resend.dev>')
  if (!apiKey || !from) return null
  if (VERCEL_ENV !== 'production' && !testTo) return null
  return { apiKey, from, testTo, environment: VERCEL_ENV || 'development' }
}

export interface Email {
  to: string
  subject: string
  html: string
  text: string
  headers?: Record<string, string>
}

/**
 * What happened to a batch. `sent`: Resend has it. `refused`: something in it is invalid, so it will
 * never be accepted as it is. `later`: a passing problem, try again later. `stop`: nothing will send
 * for now (out of quota, or a wrong API key or domain).
 */
export type BatchResult = 'sent' | 'refused' | 'later' | 'stop'

/** What an error response from Resend means for the batch. */
async function explainRefusal(response: Response): Promise<BatchResult> {
  const problem: { name?: string } = await response.json().catch(() => ({}))
  // An earlier try with this key went through, and the batch has changed since (someone left the Group).
  if (response.status === 409 && problem.name === 'invalid_idempotent_request') return 'sent'
  // Resend's message can quote an email address, so log only the kind of problem.
  console.error(`Resend refused a batch: ${response.status} ${problem.name ?? ''}`)
  if (response.status === 401 || response.status === 403 || problem.name?.endsWith('_quota_exceeded')) return 'stop'
  if (response.status === 409 || response.status === 429 || response.status >= 500) return 'later'
  return 'refused'
}

async function tryBatch(config: EmailConfig, emails: Email[], key: string): Promise<BatchResult> {
  try {
    const response = await fetch(BATCH_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': key,
      },
      body: JSON.stringify(emails.map((email) => ({ ...email, from: config.from }))),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    return response.ok ? 'sent' : await explainRefusal(response)
  } catch (error) {
    console.error('Couldn’t reach Resend:', error)
    return 'later'
  }
}

/**
 * Sends up to `MAX_EMAILS_PER_BATCH` emails, trying a few times. Resend remembers the key for 24 hours,
 * so sending the same batch again with it within that time never delivers it twice. Previews copy the
 * live site's queue, so the key also says which kind of site sent it: a preview's test emails must
 * never make Resend think the live site's were sent.
 */
export async function sendBatch(config: EmailConfig, emails: Email[], batchKey: string): Promise<BatchResult> {
  const key = `${config.environment}-${batchKey}`
  let result = await tryBatch(config, emails, key)
  for (const delay of RETRY_DELAYS_MS) {
    if (result !== 'later') break
    await new Promise((resolve) => setTimeout(resolve, delay))
    result = await tryBatch(config, emails, key)
  }
  return result
}
