/**
 * Frontend-only demo accounts for the Login screen.
 * Replace this module with real auth (Abeer / Dana) when Supabase sign-in is ready.
 * Do not call Supabase from here.
 */

export type MockAuthRole = 'customer' | 'carrier'

export type MockAccount = {
  email: string
  password: string
  role: MockAuthRole
  fullName: string
}

export const MOCK_ACCOUNTS: readonly MockAccount[] = [
  {
    email: 'customer@cargofit.app',
    password: 'customer123',
    role: 'customer',
    fullName: 'Demo Customer',
  },
  {
    email: 'carrier@cargofit.app',
    password: 'carrier123',
    role: 'carrier',
    fullName: 'Demo Carrier',
  },
] as const

export type MockSignInResult =
  | { ok: true; account: MockAccount }
  | { ok: false; reason: 'invalid' | 'role_mismatch' }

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
  return { ok: true, account }
}

/** Simulated network delay so the Login button can show a loading state. */
export function mockSignInDelay(ms = 650): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
