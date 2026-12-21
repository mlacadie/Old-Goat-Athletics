import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // The Add / Edit Group form and the Group gallery send an image of up to MAX_UPLOAD_BYTES (src/data/images.ts). The
      // default is 1 MB, and Vercel refuses anything over 4.5 MB.
      bodySizeLimit: '2mb',
    },
  },
}

export default nextConfig
