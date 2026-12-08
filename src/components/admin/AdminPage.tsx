import { Box, Container, Stack, Typography } from '@mui/material'
import { colors } from '../../theme'
import type { AdminGroup } from '../../types/group'
import AdminGroupsTable from './AdminGroupsTable'

/** The Admin page (`/admin`), for Site Admins only: every Group, with view, edit, and delete. */
export default function AdminPage({ groups }: { groups: AdminGroup[] }) {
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
            Every Group on the site, newest first. Open one to see its members-only content or remove Members.
          </Typography>
        </Stack>
        <AdminGroupsTable groups={groups} />
      </Container>
    </Box>
  )
}
