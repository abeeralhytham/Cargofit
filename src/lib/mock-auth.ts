/**
 * Frontend-only demo accounts for the Login screen.
 * Replace this module with real auth (Abeer / Dana) when Supabase sign-in is ready.
 * Do not call Supabase from here.
 *
 * Demo accounts (local only):
 * - customer@cargofit.app / customer123 — active customer
 * - carrier@cargofit.app / carrier123 — verified carrier
 * - suspended.customer@cargofit.app / suspend123 — suspended customer
 * - suspended.carrier@cargofit.app / suspend123 — suspended carrier
 * - unverified.carrier@cargofit.app / unverified123 — pending verification carrier
 * - rejected.carrier@cargofit.app / rejected123 — carrier with a licence number that is not verified
 */

import type { CarrierVerificationStatus } from '@/lib/carrier-verification'

export type MockAuthRole = 'customer' | 'carrier'

export type MockAccount = {
  email: string
  password: string
  role: MockAuthRole
  fullName: string
  phone: string
  /** Transport license for carriers. Empty for customers. */
  transportLicense: string
  account_status: 'active' | 'suspended'
  /**
   * Carriers only. Kept for Task 3 offer gates.
   * True only when carrierVerificationStatus is verified.
   */
  carrierVerified: boolean
  /** Carriers only. Customers are treated as verified. */
  carrierVerificationStatus: CarrierVerificationStatus
}

export const MOCK_ACCOUNTS: readonly MockAccount[] = [
  {
    email: 'customer@cargofit.app',
    password: 'customer123',
    role: 'customer',
    fullName: 'Demo Customer',
    phone: '+966 50 000 0000',
    transportLicense: '',
    account_status: 'active',
    carrierVerified: true,
    carrierVerificationStatus: 'verified',
  },
  {
    email: 'carrier@cargofit.app',
    password: 'carrier123',
    role: 'carrier',
    fullName: 'Demo Carrier',
    phone: '+966 55 111 2222',
    transportLicense: 'TL-10001',
    account_status: 'active',
    carrierVerified: true,
    carrierVerificationStatus: 'verified',
  },
  {
    email: 'suspended.customer@cargofit.app',
    password: 'suspend123',
    role: 'customer',
    fullName: 'Suspended Customer',
    phone: '+966 50 111 0000',
    transportLicense: '',
    account_status: 'suspended',
    carrierVerified: true,
    carrierVerificationStatus: 'verified',
  },
  {
    email: 'suspended.carrier@cargofit.app',
    password: 'suspend123',
    role: 'carrier',
    fullName: 'Suspended Carrier',
    phone: '+966 55 222 0000',
    transportLicense: 'TL-88001',
    account_status: 'suspended',
    carrierVerified: true,
    carrierVerificationStatus: 'verified',
  },
  {
    email: 'unverified.carrier@cargofit.app',
    password: 'unverified123',
    role: 'carrier',
    fullName: 'Unverified Carrier',
    phone: '+966 55 333 4444',
    transportLicense: 'TL-90001',
    account_status: 'active',
    carrierVerified: false,
    carrierVerificationStatus: 'pending',
  },
  {
    email: 'rejected.carrier@cargofit.app',
    password: 'rejected123',
    role: 'carrier',
    fullName: 'Rejected Carrier',
    phone: '+966 55 444 5555',
    transportLicense: 'TL-70001',
    account_status: 'active',
    carrierVerified: false,
    carrierVerificationStatus: 'pending',
  },
] as const

export type MockSignInResult =
  | { ok: true; account: MockAccount }
  | { ok: false; reason: 'invalid' | 'role_mismatch' | 'suspended'; account?: MockAccount }

export function signInWithMock(
  email: string,
  password: string,
  expectedRole: MockAuthRole,
): MockSignInResult {
  const normalized = email.trim().toLowerCase()
  const account = MOCK_ACCOUNTS.find(
    (row) => row.email === normalized && row.password === password,
  )
  if (!account) {
    return { ok: false, reason: 'invalid' }
  }
  if (account.role !== expectedRole) {
    return { ok: false, reason: 'role_mismatch' }
  }
  if (account.account_status === 'suspended') {
    return { ok: false, reason: 'suspended', account }
  }
  return { ok: true, account }
}

/** Simulated network delay so the Login button can show a loading state. */
export function mockSignInDelay(ms = 650): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
