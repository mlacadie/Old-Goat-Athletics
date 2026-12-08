import type { Metadata } from 'next'
import SecuritySettings from '../../../components/account/SecuritySettings'

export const metadata: Metadata = { title: 'Sign-in & security | Old Goat Athletics' }

export default function Page() {
  return <SecuritySettings />
}
