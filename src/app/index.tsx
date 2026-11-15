import { Redirect } from 'expo-router'

import { dashboardHref } from '@/components/auth/auth-role'
import { useAuth } from '@/providers/auth-provider'

/** `/` has no screen of its own. Send each role to its dashboard, and everyone else to welcome. */
export default function Index() {
  const { profile, isPreview } = useAuth()
  const signedIn = (isPreview || profile !== null) && profile?.account_status !== 'suspended'

  if (signedIn && profile?.role === 'customer') {
    return <Redirect href={dashboardHref('customer')} />
  }
  if (signedIn && profile?.role === 'carrier') {
    return <Redirect href={dashboardHref('carrier')} />
  }
  return <Redirect href="/welcome" />
}
