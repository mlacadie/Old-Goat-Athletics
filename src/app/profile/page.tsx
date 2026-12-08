import type { Metadata } from 'next'
import AccountSettings from '../../components/account/AccountSettings'

export const metadata: Metadata = { title: 'Profile | Old Goat Athletics' }

export default function Page() {
  return <AccountSettings />
}
