import type { Session } from '@supabase/supabase-js'
import { createContext } from 'react'

import type { CarrierVerificationStatus } from '@/lib/carrier-verification'

export type AppProfile = {
  id: string
  full_name: string
  phone: string
  role: 'customer' | 'carrier' | 'admin'
  account_status: 'active' | 'suspended'
  /** Customers are always allowed. Carriers are allowed only when license_verified_at is set. */
  carrierVerified: boolean
  /** Carriers: verified when license_verified_at is set, otherwise pending. */
  carrierVerificationStatus?: CarrierVerificationStatus
  /** profiles.license_number. Null when the account has no licence on file. */
  license_number?: string | null
  /** profiles.license_verified_at. Set when an admin has verified the licence. */
  license_verified_at?: string | null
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
