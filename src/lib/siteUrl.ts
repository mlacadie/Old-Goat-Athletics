import 'server-only'

/**
 * The full address of a path on this site, for links in emails. On the live site that's the custom
 * domain once there is one (Vercel sets these variables itself).
 */
export function siteUrl(path: string): string {
  const { VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_BRANCH_URL } = process.env
  const host = VERCEL_ENV === 'production' ? VERCEL_PROJECT_PRODUCTION_URL : VERCEL_BRANCH_URL
  return new URL(path, host ? `https://${host}` : 'http://localhost:3000').href
}
