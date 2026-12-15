import { Box, Container, Stack, Typography } from '@mui/material'
import { colors } from '../../theme'
import type { AdminGroup } from '../../types/group'
import AdminGroupsTable from './AdminGroupsTable'

/** A heading above one of the Admin page's tables. */
function TableHeading({ id, children }: { id: string; children: string }) {
  return (
    <Typography id={id} variant="h2" sx={{ fontSize: { xs: '1.8rem', md: '2.1rem' }, color: colors.navyDarker, mb: 2 }}>
      {children}
    </Typography>
  )
}

/**
 * The Admin page (`/admin`), for Site Admins only: Groups waiting for approval, with Approve and
 * Reject (Group Approval), then every Group, with view, edit, and delete.
 */
export default function AdminPage({ groups }: { groups: AdminGroup[] }) {
  // Oldest first, so the Group that has waited longest is reviewed first.
  const pending = groups.filter((group) => group.status === 'pending').toReversed()

  return (
    <Box component="section" sx={{ bgcolor: colors.bone, py: { xs: 14, md: 18 } }}>
      <Container maxWidth="lg">
        <Stack spacing={1.25} sx={{ mb: 4.5 }}>
          <Typography
            sx={{
              color: colors.navy,
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              fontSize: '0.85rem',
            }}
          >
            Site Admin
          </Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: '2.6rem', md: '3.2rem' }, color: colors.navyDarker }}>
            Admin
          </Typography>
          <Typography sx={{ color: 'text.secondary', maxWidth: 560, fontSize: '1.05rem' }}>
            New Groups wait here until you approve them. Open any Group to see its members-only content or remove
            Members.
          </Typography>
        </Stack>
        <Box component="section" aria-labelledby="pending-groups-heading" sx={{ mb: { xs: 6, md: 8 } }}>
          <TableHeading id="pending-groups-heading">{`Waiting for approval (${pending.length})`}</TableHeading>
          <AdminGroupsTable
            groups={pending}
            mode="review"
            label="Groups waiting for approval"
            emptyMessage="No Groups are waiting for approval."
          />
        </Box>
        <Box component="section" aria-labelledby="all-groups-heading">
          <TableHeading id="all-groups-heading">All Groups</TableHeading>
          <AdminGroupsTable groups={groups} mode="manage" label="All Groups" emptyMessage="There are no Groups yet." />
        </Box>
      </Container>
    </Box>
  )
}
