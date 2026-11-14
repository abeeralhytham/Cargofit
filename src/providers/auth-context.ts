import type { Session } from '@supabase/supabase-js'
import { createContext } from 'react'

import type { CarrierVerificationStatus } from '@/lib/carrier-verification'

export type AppProfile = {
  id: string
  full_name: string
  phone: string
  role: 'customer' | 'carrier' | 'admin'
  account_status: 'active' | 'suspended'
  /** False only when sign-up stored carrier_verified: false. Legacy accounts stay allowed. */
  carrierVerified: boolean
  /** Pending / verified / rejected for carriers. Defaults to verified when omitted (legacy). */
  carrierVerificationStatus?: CarrierVerificationStatus
  /** Present for local mock sessions when there is no Supabase session email. */
  email?: string
  /** Present for local mock carrier sessions. Not a database column in this app yet. */
  transportLicense?: string
}

export type AuthContextValue = {
  session: Session | null
  profile: AppProfile | null
  loading: boolean
  isPreview: boolean
  authMessage: string | null
  signOut: () => Promise<void>
  enterPreview: (role: 'customer' | 'carrier') => void
  /** Frontend-only mock login. Easy to remove when real sign-in is wired. */
  enterLocalSession: (options: {
    role: 'customer' | 'carrier'
    fullName?: string
    phone?: string
    email?: string
    transportLicense?: string
    account_status?: 'active' | 'suspended'
    carrierVerified?: boolean
    carrierVerificationStatus?: CarrierVerificationStatus
  }) => void
  /**
   * Frontend-only: update a rejected license and move status back to pending.
   * No-op outside local mock sessions.
   */
  resubmitCarrierLicense: (transportLicense: string) => { ok: true } | { ok: false; reason: string }
}

export const AuthContext = createContext<AuthContextValue | null>(null)
