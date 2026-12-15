import Link from 'next/link'
import { Box, Container, Stack, Typography } from '@mui/material'
import BlockIcon from '@mui/icons-material/Block'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'
import { colors } from '../../theme'
import type { GroupStatus } from '../../types/group'
import GroupApprovalButtons from '../admin/GroupApprovalButtons'

interface Props {
  groupId: string
  groupName: string
  status: Exclude<GroupStatus, 'approved'>
  /** Site Admins get Approve (and Reject, while pending) here; the Owner just gets the explanation. */
  siteAdmin: boolean
}

/**
 * The Contact link's look. A plain Next.js Link, because this is a server component: MUI's Link with
 * `component={Link}` would pass a function to a client component, which fails at render.
 */
const contactLinkStyle = { color: colors.navy, fontWeight: 600 }

/** What the notice says, to the Owner or to a Site Admin. */
function noticeText(status: Props['status'], siteAdmin: boolean): { title: string; body: string } {
  if (status === 'pending') {
    return siteAdmin
      ? {
          title: 'Waiting for approval',
          body: 'Only its Owner and Site Admins can see this Group. Approve it to list it on the Groups page.',
        }
      : {
          title: 'Waiting for approval',
          body: 'A Site Admin reviews every new Group before it’s listed on the Groups page. Until then, only you and Site Admins can see this page. You can keep editing it in the meantime.',
        }
  }
  return siteAdmin
    ? {
        title: 'Not approved',
        body: 'This Group was rejected, so only its Owner and Site Admins can see it. Approve it to list it on the Groups page.',
      }
    : {
        title: 'Not approved',
        body: 'A Site Admin rejected this Group, so it isn’t listed on the Groups page and only you and Site Admins can see it.',
      }
}

/**
 * Group Approval on the Group page: a strip under the hero while the Group is pending or rejected.
 * Only its Owner and Site Admins can see such a Group, so only they ever get this.
 */
export default function ApprovalNotice({ groupId, groupName, status, siteAdmin }: Props) {
  const { title, body } = noticeText(status, siteAdmin)
  const Icon = status === 'pending' ? HourglassEmptyIcon : BlockIcon

  return (
    <Box
      component="section"
      aria-labelledby="approval-notice-heading"
      sx={{
        bgcolor: status === 'pending' ? 'rgba(201,152,47,0.16)' : 'rgba(211,47,47,0.08)',
        borderBottom: `1px solid ${colors.grayLight}`,
      }}
    >
      <Container maxWidth="lg" sx={{ py: { xs: 2.5, md: 3 } }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={{ xs: 2, md: 3 }}
          sx={{ alignItems: { md: 'center' } }}
        >
          <Stack direction="row" spacing={1.5} sx={{ flexGrow: 1, alignItems: 'flex-start' }}>
            <Icon
              aria-hidden="true"
              sx={{ mt: 0.25, color: status === 'pending' ? colors.navy : 'error.main' }}
            />
            <Box>
              <Typography id="approval-notice-heading" component="h2" sx={{ fontWeight: 700, color: colors.navyDarker }}>
                {title}
              </Typography>
              <Typography sx={{ color: '#2b3442', lineHeight: 1.6 }}>
                {body}
                {status === 'rejected' && !siteAdmin && (
                  <>
                    {' '}Questions?{' '}
                    <Link href="/contact" style={contactLinkStyle}>
                      Contact us
                    </Link>
                    .
                  </>
                )}
              </Typography>
            </Box>
          </Stack>
          {siteAdmin && (
            <GroupApprovalButtons groupId={groupId} groupName={groupName} canReject={status === 'pending'} />
          )}
        </Stack>
      </Container>
    </Box>
  )
}
