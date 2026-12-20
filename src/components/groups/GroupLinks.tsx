import type { ComponentType } from 'react'
import { Box, Typography } from '@mui/material'
import type { SvgIconProps } from '@mui/material/SvgIcon'
import FacebookIcon from '@mui/icons-material/Facebook'
import InstagramIcon from '@mui/icons-material/Instagram'
import LanguageIcon from '@mui/icons-material/Language'
import LinkedInIcon from '@mui/icons-material/LinkedIn'
import NorthEastIcon from '@mui/icons-material/NorthEast'
import XIcon from '@mui/icons-material/X'
import YouTubeIcon from '@mui/icons-material/YouTube'
import TikTokIcon from '../icons/TikTokIcon'
import { colors } from '../../theme'
import type { GroupLink } from '../../types/group'
import { hairline } from './styles'

/** Sites that get their own icon. Anything else (a Group's website, Strava, ...) gets a globe. */
const SITE_ICONS: Record<string, ComponentType<SvgIconProps>> = {
  'facebook.com': FacebookIcon,
  'instagram.com': InstagramIcon,
  'linkedin.com': LinkedInIcon,
  'tiktok.com': TikTokIcon,
  'twitter.com': XIcon,
  'x.com': XIcon,
  'youtube.com': YouTubeIcon,
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** One link: the site's icon, the Owner's label, and an arrow, on one row with a hairline under it. */
function LinkRow({ link }: { link: GroupLink }) {
  const Icon = SITE_ICONS[hostOf(link.url)] ?? LanguageIcon

  return (
    <Box
      component="a"
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        minHeight: 44,
        color: colors.navyDarker,
        fontSize: '0.95rem',
        fontWeight: 500,
        textDecoration: 'none',
        transition: 'color 150ms cubic-bezier(0.22, 1, 0.36, 1)',
        '&:hover': { color: colors.navy },
        '&:focus-visible': { outline: `2px solid ${colors.navy}`, outlineOffset: 2, borderRadius: '4px' },
      }}
    >
      <Icon aria-hidden="true" sx={{ fontSize: 18, color: 'text.secondary' }} />
      <Box component="span" sx={{ flexGrow: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        {link.label}
      </Box>
      <NorthEastIcon aria-hidden="true" sx={{ fontSize: 16, color: 'text.secondary' }} />
    </Box>
  )
}

/** The Group's website and socials, as a short list. Group Owners add up to MAX_GROUP_LINKS of them. */
export default function GroupLinks({ links }: { links: GroupLink[] }) {
  return (
    <Box component="nav" aria-labelledby="group-links-heading" sx={{ minWidth: 0 }}>
      <Typography id="group-links-heading" component="h2" sx={{ m: 0, mb: 0.5, color: 'text.secondary', fontSize: '0.9rem', fontWeight: 400 }}>
        Links
      </Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {links.map((link, index) => (
          <Box component="li" key={link.url} sx={{ borderBottom: index < links.length - 1 ? hairline : 'none' }}>
            <LinkRow link={link} />
          </Box>
        ))}
      </Box>
    </Box>
  )
}
