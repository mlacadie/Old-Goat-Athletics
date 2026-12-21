/** The files a User can pick for a Group image or the Group gallery. */
export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp'

/** The biggest file a User can pick. The browser shrinks it before uploading. */
export const MAX_PICKED_MB = 10

/** The biggest image the server accepts, after the browser has shrunk it. */
export const MAX_UPLOAD_BYTES = 1.5 * 1024 * 1024

/** The longest side, in pixels, a picked image is shrunk to. */
export const IMAGE_MAX_SIDE = 1600

/** What the Add / Edit Group form sends in place of a file to remove the Group image. */
export const REMOVE_IMAGE = 'remove'
