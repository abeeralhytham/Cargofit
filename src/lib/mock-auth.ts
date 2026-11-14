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
 * - unverified.carrier@cargofit.app / unverified123 — unverified carrier
 */

export type MockAuthRole = 'customer' | 'carrier'

export type MockAccount = {
  email: string
  password: string
  role: MockAuthRole
  fullName: string
  account_status: 'active' | 'suspended'
  /** Carriers only. Customers ignore this and are treated as verified. */
  carrierVerified: boolean
}

export const MOCK_ACCOUNTS: readonly MockAccount[] = [
  {
    email: 'customer@cargofit.app',
    password: 'customer123',
    role: 'customer',
    fullName: 'Demo Customer',
    account_status: 'active',
    carrierVerified: true,
  },
  {
    email: 'carrier@cargofit.app',
    password: 'carrier123',
    role: 'carrier',
    fullName: 'Demo Carrier',
    account_status: 'active',
    carrierVerified: true,
  },
  {
    email: 'suspended.customer@cargofit.app',
    password: 'suspend123',
    role: 'customer',
    fullName: 'Suspended Customer',
    account_status: 'suspended',
    carrierVerified: true,
  },
  {
    email: 'suspended.carrier@cargofit.app',
    password: 'suspend123',
    role: 'carrier',
    fullName: 'Suspended Carrier',
    account_status: 'suspended',
    carrierVerified: true,
  },
  {
    email: 'unverified.carrier@cargofit.app',
    password: 'unverified123',
    role: 'carrier',
    fullName: 'Unverified Carrier',
    account_status: 'active',
    carrierVerified: false,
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
