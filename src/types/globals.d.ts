export {}

declare global {
  /**
   * Extra claims in Clerk's session token. Clerk dashboard → Sessions → Customize session token adds
   * `{ "metadata": "{{user.public_metadata}}" }`, so the server can read a User's role without a
   * call to Clerk. Site Admins have `{ "role": "admin" }` in their public metadata.
   */
  interface CustomJwtSessionClaims {
    metadata?: { role?: string }
  }
}
