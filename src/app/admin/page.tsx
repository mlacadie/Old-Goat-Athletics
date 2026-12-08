import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import AdminPage from '../../components/admin/AdminPage'
import { listGroupsForAdmin } from '../../lib/groups'
import { isSiteAdmin } from '../../lib/viewer'

export const metadata: Metadata = {
  title: 'Admin | Old Goat Athletics',
  robots: { index: false },
}

// Groups change at any time, and who may see this page depends on the viewer.
export const dynamic = 'force-dynamic'

/** Site Admins only. The proxy already turns everyone else away; this checks again. */
export default async function Page() {
  if (!(await isSiteAdmin())) notFound()
  return <AdminPage groups={await listGroupsForAdmin()} />
}
