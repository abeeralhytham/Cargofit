import { canAccessRole, deniedRoleHref, normalizeGccPhone, readAuthRole } from '@/components/auth/auth-role'
import {
  resolveCarrierVerificationStatus,
  type CarrierVerificationStatus,
} from '@/lib/carrier-verification'
import { signInWithMock } from '@/lib/mock-auth'
import { createLocalSessionProfile } from '@/lib/preview'
import { insertCarrierOffer, type NewCarrierOffer } from '@/lib/queries/offers'
import { showCarrierDetails, showTransportDocument } from '@/lib/queries/status'
import type { RequestStatus } from '@/lib/queries/requests'

const REQUEST_STATUSES: RequestStatus[] = [
  'open',
  'offered',
  'confirmed',
  'picked_up',
  'in_transit',
  'delivered',
  'cancelled',
]

const CARRIER_VISIBLE: RequestStatus[] = ['confirmed', 'picked_up', 'in_transit', 'delivered']
const DOCUMENT_VISIBLE: RequestStatus[] = ['picked_up', 'in_transit', 'delivered']

function carrierOffer(overrides: Partial<NewCarrierOffer> = {}): NewCarrierOffer {
  return {
    requestId: 'CF-2101',
    tripId: 'tr-2001',
    priceSar: 100,
    proposedPickupAt: '2026-11-25T08:00:00+03:00',
    ...overrides,
  }
}

describe('Business Rules', () => {
  describe('showCarrierDetails', () => {
    it('UT-M88: shows carrier details only after the request is confirmed', () => {
      for (const status of REQUEST_STATUSES) {
        expect(showCarrierDetails(status)).toBe(CARRIER_VISIBLE.includes(status))
      }
    })
  })

  describe('showTransportDocument', () => {
    it('UT-M89: shows the transport document only after pickup, including when carrier details are already visible', () => {
      for (const status of REQUEST_STATUSES) {
        expect(showTransportDocument(status)).toBe(DOCUMENT_VISIBLE.includes(status))
      }

      expect(showCarrierDetails('confirmed')).toBe(true)
      expect(showTransportDocument('confirmed')).toBe(false)
    })
  })

  describe('resolveCarrierVerificationStatus', () => {
    it('UT-M90: keeps an explicit license status and derives one only when it is missing', () => {
      const explicit: CarrierVerificationStatus[] = ['verified', 'pending']

      for (const status of explicit) {
        expect(resolveCarrierVerificationStatus(status, false)).toBe(status)
        expect(resolveCarrierVerificationStatus(status, true)).toBe(status)
      }

      expect(resolveCarrierVerificationStatus(undefined, true)).toBe('verified')
      expect(resolveCarrierVerificationStatus(undefined, false)).toBe('pending')
    })
  })

  describe('createLocalSessionProfile', () => {
    it('UT-M91: forces a customer to verified, derives a carrier flag from status, and trims stored fields', () => {
      const customer = createLocalSessionProfile({
        role: 'customer',
        fullName: '   ',
        phone: '  +966 50  ',
        email: '  customer@example.com  ',
        transportLicense: 'TL-SHOULD-DROP',
        carrierVerified: false,
        carrierVerificationStatus: 'pending',
      })

      expect(customer).toEqual({
        id: 'preview',
        full_name: 'Preview User',
        phone: '+966 50',
        email: 'customer@example.com',
        transportLicense: '',
        license_number: null,
        license_verified_at: null,
        role: 'customer',
        account_status: 'active',
        carrierVerified: true,
        carrierVerificationStatus: 'verified',
      })

      const unverified = createLocalSessionProfile({
        role: 'carrier',
        fullName: '  Nora  ',
        phone: '  +966 55  ',
        email: '  nora@example.com ',
        transportLicense: '  TL-1  ',
        account_status: 'suspended',
        carrierVerified: true,
        carrierVerificationStatus: 'pending',
      })

      expect(unverified).toEqual({
        id: 'preview',
        full_name: 'Nora',
        phone: '+966 55',
        email: 'nora@example.com',
        transportLicense: 'TL-1',
        license_number: 'TL-1',
        license_verified_at: null,
        role: 'carrier',
        account_status: 'suspended',
        carrierVerified: false,
        carrierVerificationStatus: 'pending',
      })

      const derived = createLocalSessionProfile({ role: 'carrier', fullName: 'A' })
      expect(derived.carrierVerificationStatus).toBe('verified')
      expect(derived.carrierVerified).toBe(true)
      expect(derived.transportLicense).toBe('')
      expect(derived.account_status).toBe('active')

      const pending = createLocalSessionProfile({
        role: 'carrier',
        fullName: 'A',
        carrierVerified: false,
      })
      expect(pending.carrierVerificationStatus).toBe('pending')
      expect(pending.carrierVerified).toBe(false)
    })
  })

  describe('signInWithMock', () => {
    it('UT-M92: signs in active demo accounts for their own role and accepts a trimmed email', () => {
      expect(signInWithMock('  Customer@cargofit.app  ', 'customer123', 'customer')).toMatchObject({
        ok: true,
        account: { email: 'customer@cargofit.app', role: 'customer', account_status: 'active' },
      })
      expect(signInWithMock('carrier@cargofit.app', 'carrier123', 'carrier')).toMatchObject({
        ok: true,
        account: { role: 'carrier', carrierVerificationStatus: 'verified', carrierVerified: true },
      })
      expect(signInWithMock('unverified.carrier@cargofit.app', 'unverified123', 'carrier')).toMatchObject({
        ok: true,
        account: { account_status: 'active', carrierVerificationStatus: 'pending', carrierVerified: false },
      })
      expect(signInWithMock('rejected.carrier@cargofit.app', 'rejected123', 'carrier')).toMatchObject({
        ok: true,
        account: { account_status: 'active', carrierVerificationStatus: 'pending', carrierVerified: false },
      })
    })

    it('UT-M93: reports invalid credentials, then a role mismatch, then a suspended account', () => {
      expect(signInWithMock('customer@cargofit.app', 'wrong', 'customer')).toEqual({
        ok: false,
        reason: 'invalid',
      })
      expect(signInWithMock('missing@cargofit.app', 'customer123', 'customer')).toEqual({
        ok: false,
        reason: 'invalid',
      })
      expect(signInWithMock('customer@cargofit.app', ' customer123', 'customer')).toEqual({
        ok: false,
        reason: 'invalid',
      })
      expect(signInWithMock('', '', 'carrier')).toEqual({ ok: false, reason: 'invalid' })

      expect(signInWithMock('suspended.customer@cargofit.app', 'suspend123', 'carrier')).toEqual({
        ok: false,
        reason: 'role_mismatch',
      })
      expect(signInWithMock('suspended.customer@cargofit.app', 'suspend123', 'customer')).toMatchObject({
        ok: false,
        reason: 'suspended',
        account: { email: 'suspended.customer@cargofit.app', role: 'customer', account_status: 'suspended' },
      })
      expect(signInWithMock('suspended.carrier@cargofit.app', 'suspend123', 'carrier')).toMatchObject({
        ok: false,
        reason: 'suspended',
        account: { role: 'carrier', account_status: 'suspended' },
      })
    })
  })

  describe('role access', () => {
    it('UT-M94: blocks the wrong role and suspended accounts, then sends an active user to that role home', () => {
      const customer = { role: 'customer', account_status: 'active' as const }
      const carrier = { role: 'carrier', account_status: 'active' as const }
      const suspendedCustomer = { role: 'customer', account_status: 'suspended' as const }
      const admin = { role: 'admin', account_status: 'active' as const }

      expect(canAccessRole(customer, 'customer')).toBe(true)
      expect(canAccessRole(carrier, 'carrier')).toBe(true)
      expect(canAccessRole(customer, 'carrier')).toBe(false)
      expect(canAccessRole(carrier, 'customer')).toBe(false)
      expect(canAccessRole(suspendedCustomer, 'customer')).toBe(false)
      expect(canAccessRole({ role: 'carrier', account_status: 'suspended' }, 'carrier')).toBe(false)
      expect(canAccessRole(null, 'customer')).toBe(false)
      expect(canAccessRole(undefined, 'carrier')).toBe(false)
      expect(canAccessRole(admin, 'customer')).toBe(false)
      expect(canAccessRole(admin, 'carrier')).toBe(false)

      expect(deniedRoleHref(customer)).toBe('/customer')
      expect(deniedRoleHref(carrier)).toBe('/carrier')
      expect(deniedRoleHref(suspendedCustomer)).toBe('/welcome')
      expect(deniedRoleHref({ role: 'carrier', account_status: 'suspended' })).toBe('/welcome')
      expect(deniedRoleHref(admin)).toBe('/welcome')
      expect(deniedRoleHref(null)).toBe('/welcome')
      expect(deniedRoleHref(undefined)).toBe('/welcome')

      expect(readAuthRole('customer')).toBe('customer')
      expect(readAuthRole('carrier')).toBe('carrier')
      expect(readAuthRole(['carrier', 'customer'])).toBe('carrier')
      expect(readAuthRole([])).toBeNull()
      expect(readAuthRole('admin')).toBeNull()
      expect(readAuthRole(undefined)).toBeNull()
    })
  })

  describe('normalizeGccPhone', () => {
    it('UT-M95: accepts a Saudi mobile number and uses Saudi rules when the dial code is unknown', () => {
      expect(normalizeGccPhone('512345678', '966')).toBe('+966512345678')
      expect(normalizeGccPhone('0512345678', '966')).toBe('+966512345678')
      expect(normalizeGccPhone('+966 51 234 5678', '966')).toBe('+966512345678')
      expect(normalizeGccPhone('9660512345678', '966')).toBe('+966512345678')
      expect(normalizeGccPhone('5a12345678', '966')).toBe('+966512345678')
      expect(normalizeGccPhone('512345678', '000')).toBe('+966512345678')

      expect(normalizeGccPhone('412345678', '966')).toBeNull()
      expect(normalizeGccPhone('5123456789', '966')).toBeNull()
      expect(normalizeGccPhone('00512345678', '966')).toBeNull()
      expect(normalizeGccPhone('', '966')).toBeNull()
    })

    it('UT-M96: accepts one valid local pattern for each other GCC country and rejects a mismatched prefix', () => {
      expect(normalizeGccPhone('512345678', '971')).toBe('+971512345678')
      expect(normalizeGccPhone('412345678', '971')).toBeNull()

      expect(normalizeGccPhone('51234567', '965')).toBe('+96551234567')
      expect(normalizeGccPhone('41234567', '965')).toBeNull()

      expect(normalizeGccPhone('31234567', '974')).toBe('+97431234567')
      expect(normalizeGccPhone('21234567', '974')).toBeNull()

      expect(normalizeGccPhone('31234567', '973')).toBe('+97331234567')
      expect(normalizeGccPhone('51234567', '973')).toBeNull()

      expect(normalizeGccPhone('71234567', '968')).toBe('+96871234567')
      expect(normalizeGccPhone('51234567', '968')).toBeNull()
    })
  })

  describe('insertCarrierOffer', () => {
    it('UT-M97: rejects a preview carrier, blank ids, and a non-positive price before Supabase', async () => {
      // createPreviewCarrierOffer stores a non-positive price. This insert rejects that price first.
      await expect(insertCarrierOffer('preview', carrierOffer({ priceSar: 0 }))).rejects.toThrow(
        'Preview data must not be loaded from Supabase',
      )
      await expect(insertCarrierOffer('', carrierOffer())).rejects.toThrow('A signed-in carrier is required')
      await expect(insertCarrierOffer('   ', carrierOffer())).rejects.toThrow('A signed-in carrier is required')

      await expect(insertCarrierOffer('carrier-1', carrierOffer({ requestId: '   ' }))).rejects.toThrow('not_found')
      await expect(insertCarrierOffer('carrier-1', carrierOffer({ tripId: '  ' }))).rejects.toThrow('not_found')

      await expect(insertCarrierOffer('carrier-1', carrierOffer({ priceSar: 0 }))).rejects.toThrow('invalid')
      await expect(insertCarrierOffer('carrier-1', carrierOffer({ priceSar: -5 }))).rejects.toThrow('invalid')
      await expect(insertCarrierOffer('carrier-1', carrierOffer({ priceSar: Number.NaN }))).rejects.toThrow('invalid')
      await expect(insertCarrierOffer('carrier-1', carrierOffer({ proposedPickupAt: '   ' }))).rejects.toThrow(
        'invalid',
      )
    })
  })
})
