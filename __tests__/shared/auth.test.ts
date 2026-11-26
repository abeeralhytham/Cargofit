import {
  canAccessRole,
  dashboardHref,
  deniedRoleHref,
  normalizeGccPhone,
  readAuthRole,
} from '@/components/auth/auth-role'
import { signInWithMock } from '@/lib/mock-auth'

const originalDev = (globalThis as { __DEV__?: boolean }).__DEV__

function loadCanUsePreview(dev: boolean, configured: boolean): () => boolean {
  jest.resetModules()
  ;(globalThis as { __DEV__?: boolean }).__DEV__ = dev
  jest.doMock('@/lib/supabase', () => ({
    isSupabaseConfigured: configured,
    supabase: null,
  }))
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const preview = require('@/lib/preview') as typeof import('@/lib/preview')
  return preview.canUsePreview
}

describe('Authentication', () => {
  afterEach(() => {
    ;(globalThis as { __DEV__?: boolean }).__DEV__ = originalDev
    jest.resetModules()
    jest.dontMock('@/lib/supabase')
  })

  describe('dashboardHref', () => {
    it('UT-M98: sends each role to its own home URL', () => {
      expect(dashboardHref('customer')).toBe('/customer')
      expect(dashboardHref('carrier')).toBe('/carrier')
    })
  })

  describe('role access', () => {
    it('UT-M99: rejects a blank, cased, or spaced role and does not send it to a role home', () => {
      const blank = { role: '', account_status: 'active' as const }
      const cased = { role: 'Customer', account_status: 'active' as const }
      const spaced = { role: 'customer ', account_status: 'active' as const }

      expect(canAccessRole(blank, 'customer')).toBe(false)
      expect(canAccessRole(blank, 'carrier')).toBe(false)
      expect(canAccessRole(cased, 'customer')).toBe(false)
      expect(canAccessRole(spaced, 'customer')).toBe(false)

      expect(deniedRoleHref(blank)).toBe('/welcome')
      expect(deniedRoleHref(cased)).toBe('/welcome')
      expect(deniedRoleHref(spaced)).toBe('/welcome')
    })
  })

  describe('readAuthRole', () => {
    it('UT-M100: reads only an exact customer or carrier value and ignores later array entries', () => {
      expect(readAuthRole('')).toBeNull()
      expect(readAuthRole('Customer')).toBeNull()
      expect(readAuthRole('CARRIER')).toBeNull()
      expect(readAuthRole(' customer ')).toBeNull()
      expect(readAuthRole([''])).toBeNull()
      expect(readAuthRole(['admin', 'customer'])).toBeNull()
      expect(readAuthRole(['customer'])).toBe('customer')
    })
  })

  describe('normalizeGccPhone', () => {
    it('UT-M101: accepts the remaining GCC prefixes and strips one non-Saudi trunk zero', () => {
      expect(normalizeGccPhone('61234567', '965')).toBe('+96561234567')
      expect(normalizeGccPhone('91234567', '965')).toBe('+96591234567')
      expect(normalizeGccPhone('965051234567', '965')).toBe('+96551234567')

      expect(normalizeGccPhone('51234567', '974')).toBe('+97451234567')
      expect(normalizeGccPhone('61234567', '974')).toBe('+97461234567')
      expect(normalizeGccPhone('71234567', '974')).toBe('+97471234567')

      expect(normalizeGccPhone('61234567', '973')).toBe('+97361234567')
      expect(normalizeGccPhone('91234567', '968')).toBe('+96891234567')

      expect(normalizeGccPhone('5123456', '965')).toBeNull()
      expect(normalizeGccPhone('00971512345678', '971')).toBeNull()
    })
  })

  describe('signInWithMock', () => {
    it('UT-M102: rejects a whitespace email and a password that differs only by case', () => {
      expect(signInWithMock('   ', 'customer123', 'customer')).toEqual({ ok: false, reason: 'invalid' })
      expect(signInWithMock('customer@cargofit.app', 'Customer123', 'customer')).toEqual({
        ok: false,
        reason: 'invalid',
      })
      expect(signInWithMock('carrier@cargofit.app', 'customer123', 'carrier')).toEqual({
        ok: false,
        reason: 'invalid',
      })
    })
  })

  describe('canUsePreview', () => {
    it('UT-M103: allows preview only in dev before Supabase env vars are set', () => {
      expect(loadCanUsePreview(true, false)()).toBe(true)
      expect(loadCanUsePreview(true, true)()).toBe(false)
      expect(loadCanUsePreview(false, false)()).toBe(false)
      expect(loadCanUsePreview(false, true)()).toBe(false)
    })
  })
})
