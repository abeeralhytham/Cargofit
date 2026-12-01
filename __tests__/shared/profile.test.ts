import { t } from '@/lib/i18n'
import { createLocalSessionProfile, createPreviewProfile } from '@/lib/preview'
import { validateProfile, type LocalCustomerProfile } from '@/lib/preview-profile'

type PreviewProfileModule = typeof import('@/lib/preview-profile')

function loadPreviewProfile(): PreviewProfileModule {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/preview-profile') as PreviewProfileModule
}

function profile(overrides: Partial<LocalCustomerProfile> = {}): LocalCustomerProfile {
  return {
    fullName: 'Lina Alharthi',
    email: 'lina@cargofit.app',
    phone: '+966500000000',
    ...overrides,
  }
}

async function readProfile(
  load: PreviewProfileModule['loadLocalCustomerProfile'],
  profileId: string,
  base: LocalCustomerProfile,
): Promise<LocalCustomerProfile> {
  const pending = load(profileId, base)
  jest.advanceTimersByTime(350)
  return pending
}

describe('Profile Management', () => {
  describe('createPreviewProfile', () => {
    it('UT-M104: builds an active verified preview profile and keeps carrier contact details off the customer', () => {
      const customer = createPreviewProfile('customer')
      const carrier = createPreviewProfile('carrier')

      expect(customer).toEqual({
        id: 'preview',
        full_name: 'Preview User',
        phone: '',
        email: 'preview.customer@cargofit.app',
        transportLicense: '',
        license_number: null,
        license_verified_at: null,
        role: 'customer',
        account_status: 'active',
        carrierVerified: true,
        carrierVerificationStatus: 'verified',
      })
      expect(carrier).toEqual({
        id: 'preview',
        full_name: 'Preview User',
        phone: '+966 50 000 0000',
        email: 'preview.carrier@cargofit.app',
        transportLicense: 'TL-PREVIEW',
        license_number: 'TL-PREVIEW',
        license_verified_at: '1970-01-01T00:00:00.000Z',
        role: 'carrier',
        account_status: 'active',
        carrierVerified: true,
        carrierVerificationStatus: 'verified',
      })

      customer.full_name = 'Changed'
      expect(createPreviewProfile('customer').full_name).toBe('Preview User')
    })
  })

  describe('createLocalSessionProfile', () => {
    it('UT-M105: fills omitted fields, keeps a suspended customer verified, and lets an explicit carrier status win', () => {
      const suspendedCustomer = createLocalSessionProfile({
        role: 'customer',
        account_status: 'suspended',
        transportLicense: 'TL-SHOULD-DROP',
      })

      expect(suspendedCustomer).toEqual({
        id: 'preview',
        full_name: 'Preview User',
        phone: '',
        email: '',
        transportLicense: '',
        license_number: null,
        license_verified_at: null,
        role: 'customer',
        account_status: 'suspended',
        carrierVerified: true,
        carrierVerificationStatus: 'verified',
      })

      const pending = createLocalSessionProfile({
        role: 'carrier',
        fullName: 'Fahad',
        phone: '   ',
        email: '   ',
        transportLicense: '   ',
        carrierVerified: true,
        carrierVerificationStatus: 'pending',
      })
      expect(pending).toMatchObject({
        full_name: 'Fahad',
        phone: '',
        email: '',
        transportLicense: '',
        license_number: null,
        license_verified_at: null,
        carrierVerified: false,
        carrierVerificationStatus: 'pending',
        account_status: 'active',
      })

      const verified = createLocalSessionProfile({
        role: 'carrier',
        fullName: 'Fahad',
        carrierVerified: false,
        carrierVerificationStatus: 'verified',
      })
      expect(verified.carrierVerificationStatus).toBe('verified')
      expect(verified.carrierVerified).toBe(true)
      expect(verified.license_number).toBeNull()
      expect(verified.license_verified_at).toBe('1970-01-01T00:00:00.000Z')
    })
  })

  describe('validateProfile', () => {
    it('UT-M106: accepts a complete profile, surrounding spaces, and a phone with exactly 8 digits', () => {
      expect(validateProfile(profile())).toEqual({})
      expect(
        validateProfile(
          profile({
            fullName: '  Lina Alharthi  ',
            email: '  lina@cargofit.app  ',
            phone: '  12-345-678  ',
          }),
        ),
      ).toEqual({})
      expect(validateProfile(profile({ phone: '12345678' }))).toEqual({})
    })

    it('UT-M107: reports missing fields before format errors, and rejects a short phone or a malformed email', () => {
      const required = {
        fullName: t('customer.profileNameRequired'),
        email: t('customer.profileEmailRequired'),
        phone: t('customer.profilePhoneRequired'),
      }

      expect(validateProfile(profile({ fullName: '', email: '', phone: '' }))).toEqual(required)
      expect(validateProfile(profile({ fullName: '   ', email: '  ', phone: '   ' }))).toEqual(required)

      expect(validateProfile(profile({ email: 'lina@cargofit' }))).toEqual({
        email: t('customer.profileEmailInvalid'),
      })
      expect(validateProfile(profile({ email: 'lina cargofit.app' }))).toEqual({
        email: t('customer.profileEmailInvalid'),
      })
      expect(validateProfile(profile({ phone: '1234567' }))).toEqual({
        phone: t('customer.profilePhoneInvalid'),
      })
      expect(validateProfile(profile({ phone: 'abc' }))).toEqual({
        phone: t('customer.profilePhoneInvalid'),
      })
    })
  })

  describe('saveLocalCustomerProfile', () => {
    beforeEach(() => {
      jest.useFakeTimers()
    })

    afterEach(() => {
      jest.useRealTimers()
    })

    it('UT-M108: trims a save, returns that copy on the next read, and keeps each profile id separate', async () => {
      const { saveLocalCustomerProfile, loadLocalCustomerProfile } = loadPreviewProfile()
      const base = profile({ fullName: 'Base Name', email: 'base@cargofit.app', phone: '11111111' })

      const stored = saveLocalCustomerProfile('cust-1', profile({
        fullName: '  Lina Alharthi  ',
        email: '  lina@cargofit.app ',
        phone: '  +966 50 000 0000  ',
      }))

      expect(stored).toEqual({
        fullName: 'Lina Alharthi',
        email: 'lina@cargofit.app',
        phone: '+966 50 000 0000',
      })
      await expect(readProfile(loadLocalCustomerProfile, 'cust-1', base)).resolves.toEqual(stored)
      await expect(readProfile(loadLocalCustomerProfile, 'cust-2', base)).resolves.toEqual(base)

      const replaced = saveLocalCustomerProfile('cust-1', profile({ fullName: 'Nora' }))
      await expect(readProfile(loadLocalCustomerProfile, 'cust-1', base)).resolves.toEqual(replaced)
      expect(replaced.fullName).toBe('Nora')
    })

    it('UT-M109: stores blank fields as empty strings and a saved preview row replaces the preview seed', async () => {
      const { saveLocalCustomerProfile, loadLocalCustomerProfile } = loadPreviewProfile()
      const base = profile({ fullName: '', email: 'base@cargofit.app', phone: '11111111' })

      await expect(readProfile(loadLocalCustomerProfile, 'preview', base)).resolves.toEqual({
        fullName: 'Preview User',
        email: 'preview.customer@cargofit.app',
        phone: '+966 50 000 0000',
      })

      const cleared = saveLocalCustomerProfile('preview', profile({ fullName: '   ', email: '  ', phone: ' ' }))
      expect(cleared).toEqual({ fullName: '', email: '', phone: '' })
      await expect(readProfile(loadLocalCustomerProfile, 'preview', base)).resolves.toEqual(cleared)

      const named = saveLocalCustomerProfile('other-preview', profile({ fullName: 'Huda' }))
      await expect(readProfile(loadLocalCustomerProfile, 'other-preview', base)).resolves.toEqual(named)
    })
  })
})
