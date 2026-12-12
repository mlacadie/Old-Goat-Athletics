export interface NavLink {
  label: string
  /** A route ("/groups") or a Home page Section ("/#socials"). */
  href: string
}

export const NAV_LINKS: NavLink[] = [
  { label: 'Groups', href: '/groups' },
  { label: 'Contact Us', href: '/contact' },
]

/** The Admin page, linked from the avatar menu and mobile menu for Site Admins only. */
export const ADMIN_PATH = '/admin'

/** Our sign-in page, which brings the User back to `returnTo` (a path on this site) afterwards. */
export function signInPath(returnTo: string): string {
  return `/sign-in?redirect_url=${encodeURIComponent(returnTo)}`
}
