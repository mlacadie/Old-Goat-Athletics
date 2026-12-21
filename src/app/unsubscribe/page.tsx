import type { Metadata } from 'next'
import AccountSection from '../../components/account/AccountSection'
import UnsubscribeCard from '../../components/account/UnsubscribeCard'

export const metadata: Metadata = {
  title: 'Unsubscribe | Old Goat Athletics',
  robots: { index: false },
  // The address holds the User's secret token, so don't pass it on to other sites.
  referrer: 'no-referrer',
}

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams
  return (
    <AccountSection>
      <UnsubscribeCard token={typeof token === 'string' ? token : ''} />
    </AccountSection>
  )
}
