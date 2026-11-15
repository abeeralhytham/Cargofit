import { router } from 'expo-router'
import { useEffect } from 'react'

import { dashboardHref } from '@/components/auth/auth-role'
import { useAuth } from '@/providers/auth-provider'

/** After a session starts, leave auth screens for that role's dashboard. */
export function useDashboardRedirect() {
  const { profile } = useAuth()
  const role = profile?.account_status === 'suspended' ? undefined : profile?.role

  useEffect(() => {
    if (role === 'customer' || role === 'carrier') {
      router.replace(dashboardHref(role))
    }
  }, [role])
}
