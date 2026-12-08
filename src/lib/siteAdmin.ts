/** The value of `role` in a Site Admin's Clerk public metadata. */
const SITE_ADMIN_ROLE = 'admin'

/**
 * Whether Clerk session token claims belong to a Site Admin. The one rule for who is a Site Admin,
 * shared by the server (`isSiteAdmin`, the proxy) and the Header, so they always agree. Safe to
 * import in the browser.
 */
export function hasSiteAdminRole(claims: CustomJwtSessionClaims | null | undefined): boolean {
  return claims?.metadata?.role === SITE_ADMIN_ROLE
}
