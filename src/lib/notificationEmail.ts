import 'server-only'
import { groupPath } from '../data/groups'
import { NOTIFICATIONS_PATH } from '../data/profile'
import { colors } from '../theme'
import type { NotificationMessage } from '../types/notification'
import type { Email } from './email'
import { siteUrl } from './siteUrl'

/** The theme's secondary text color, for the small print. */
const MUTED_TEXT = '#5a6270'

/** Makes text safe to put in the email's HTML: Owners and Users write most of it. */
function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function detailsHtml(details: NotificationMessage['details'] = []): string {
  return details
    .map(({ label, text, was }) => {
      const before = was ? `<br><s style="color:${MUTED_TEXT}">${escapeHtml(was)}</s>` : ''
      return `<p style="margin:0 0 12px"><strong>${escapeHtml(label)}:</strong> ${escapeHtml(text)}${before}</p>`
    })
    .join('')
}

function detailsText(details: NotificationMessage['details'] = []): string {
  return details.map(({ label, text, was }) => `${label}: ${text}${was ? ` (was ${was})` : ''}`).join('\n')
}

/**
 * The email for a Notification: a link to the Group page and a way to unsubscribe, always. Styles are
 * inline because email apps ignore most others.
 */
export function renderNotificationEmail(
  message: NotificationMessage,
  { to, groupId, unsubscribeToken }: { to: string; groupId: string; unsubscribeToken: string },
): Email {
  const groupUrl = siteUrl(groupPath(groupId))
  const settingsUrl = siteUrl(NOTIFICATIONS_PATH)
  const unsubscribeUrl = siteUrl(`/unsubscribe?token=${unsubscribeToken}`)
  const body = message.body
    ? `<p style="margin:0 0 12px">${escapeHtml(message.body).replaceAll('\n', '<br>')}</p>`
    : ''

  const reason = message.isPosterCopy
    ? 'This is your copy of what you posted.'
    : 'You got this because of a Group you own or joined.'

  const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px 12px;background:${colors.bone};font-family:Inter,'Helvetica Neue',Arial,sans-serif;font-size:16px;line-height:1.5;color:${colors.navyDarker}">
<div style="max-width:560px;margin:0 auto">
<p style="margin:0 0 16px;font-weight:700;color:${colors.navy}">Old Goat Athletics</p>
<div style="background:#ffffff;border-radius:12px;padding:28px 24px">
<p style="margin:0 0 4px;font-size:14px;color:${MUTED_TEXT}">${escapeHtml(message.intro)}</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25">${escapeHtml(message.heading)}</h1>
${detailsHtml(message.details)}${body}
<p style="margin:24px 0 0"><a href="${escapeHtml(groupUrl)}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:${colors.navy};color:#ffffff;font-weight:700;text-decoration:none">Open the Group page</a></p>
</div>
<p style="margin:16px 0 0;font-size:13px;color:${MUTED_TEXT}">${reason} <a href="${escapeHtml(settingsUrl)}" style="color:${colors.navy}">Choose what you get</a> or <a href="${escapeHtml(unsubscribeUrl)}" style="color:${colors.navy}">unsubscribe</a>.</p>
</div>
</body>
</html>`

  const text = [
    message.intro,
    message.heading,
    detailsText(message.details),
    message.body,
    `Open the Group page: ${groupUrl}`,
    `${reason}\nChoose what you get: ${settingsUrl}\nUnsubscribe: ${unsubscribeUrl}`,
  ]
    .filter(Boolean)
    .join('\n\n')

  return {
    to,
    // One line, whatever the title holds.
    subject: message.subject.replace(/\s+/g, ' '),
    html,
    text,
    headers: {
      // Gives email apps their own Unsubscribe button, which posts to this address (RFC 8058).
      'List-Unsubscribe': `<${siteUrl(`/api/unsubscribe?token=${unsubscribeToken}`)}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  }
}
