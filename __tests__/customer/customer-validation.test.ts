import { t, requestErrorText } from '@/lib/i18n'
import {
  applyRouteErrors,
  blankErrors,
  dateFromIso,
  formatPickupDate,
  hasErrors,
  parsePositive,
  parseQuantity,
  readForm,
  readPackage,
  type FieldErrors,
  type PackageDraft,
} from '@/lib/customer-new-request-form'
import { packageTotals, packageVolume } from '@/lib/customer-request-packages'
import type { ShipmentPackage } from '@/lib/queries/packages'
import type { RequestEdits } from '@/lib/queries/requests'

const FROZEN_NOW = new Date('2026-11-24T09:00:00.000Z')

function validEdits(overrides: Partial<RequestEdits> = {}): RequestEdits {
  return {
    pickupAddress: 'Al Olaya, Riyadh',
    pickupCity: 'Riyadh',
    destinationAddress: 'Al Hamra, Jeddah',
    destinationCity: 'Jeddah',
    preferredPickupDate: '2026-12-01',
    ...overrides,
  }
}

function validDraft(overrides: Partial<PackageDraft> = {}): PackageDraft {
  return {
    key: 'pkg-1',
    description: 'Retail cartons',
    lengthCm: '60',
    widthCm: '40',
    heightCm: '40',
    weightKg: '18',
    quantity: '2',
    ...overrides,
  }
}

function shipmentPackage(overrides: Partial<ShipmentPackage> = {}): ShipmentPackage {
  return {
    id: 'p1',
    description: 'Retail cartons',
    lengthCm: 100,
    widthCm: 50,
    heightCm: 40,
    weightKg: 10,
    quantity: 1,
    ...overrides,
  }
}

describe('Forms and Calculations', () => {
  describe('parsePositive', () => {
    it('UT-M33: accepts positive decimals and rejects empty, zero, negative, and non-numeric values', () => {
      expect(parsePositive('12')).toBe(12)
      expect(parsePositive(' 12.5 ')).toBe(12.5)
      expect(parsePositive('0.1')).toBe(0.1)
      expect(parsePositive('40,5')).toBe(40.5)
      expect(parsePositive('40،5')).toBe(40.5)
      expect(parsePositive('١٫٥')).toBe(1.5)
      expect(parsePositive('١٢')).toBe(12)

      expect(parsePositive('')).toBeNull()
      expect(parsePositive('1,500,000')).toBeNull()
      expect(parsePositive('   ')).toBeNull()
      expect(parsePositive('0')).toBeNull()
      expect(parsePositive('0.0')).toBeNull()
      expect(parsePositive('-1')).toBeNull()
      expect(parsePositive('1e2')).toBeNull()
      expect(parsePositive('12.5.5')).toBeNull()
      expect(parsePositive('abc')).toBeNull()
    })
  })

  describe('parseQuantity', () => {
    it('UT-M34: accepts whole quantities >= 1 and rejects fractions, zero, negatives, and padded junk', () => {
      expect(parseQuantity('1')).toBe(1)
      expect(parseQuantity(' 42 ')).toBe(42)
      expect(parseQuantity('١٢')).toBe(12)

      expect(parseQuantity('')).toBeNull()
      expect(parseQuantity('0')).toBeNull()
      expect(parseQuantity('1.5')).toBeNull()
      expect(parseQuantity('40,5')).toBeNull()
      expect(parseQuantity('١٫٥')).toBeNull()
      expect(parseQuantity('-2')).toBeNull()
      expect(parseQuantity('01')).toBe(1)
      expect(parseQuantity('1e2')).toBeNull()
      expect(parseQuantity('2.0')).toBeNull()
    })
  })

  describe('dateFromIso / formatPickupDate', () => {
    it('UT-M35: round-trips valid calendar dates and rejects malformed or impossible days', () => {
      const parsed = dateFromIso('2026-11-24')
      expect(parsed).not.toBeNull()
      expect(formatPickupDate(parsed!)).toBe('2026-11-24')

      expect(formatPickupDate(new Date(2026, 0, 5, 15, 30, 0))).toBe('2026-01-05')
      expect(dateFromIso(' 2026-12-01 ')).not.toBeNull()

      expect(dateFromIso('')).toBeNull()
      expect(dateFromIso('24/11/2026')).toBeNull()
      expect(dateFromIso('2026-11-24T10:00')).toBeNull()
      expect(dateFromIso('2026-02-31')).toBeNull()
      expect(dateFromIso('2026-13-01')).toBeNull()
    })
  })

  describe('applyRouteErrors / hasErrors', () => {
    beforeEach(() => {
      jest.useFakeTimers({ now: FROZEN_NOW })
    })

    afterEach(() => {
      jest.useRealTimers()
    })

    it('UT-M36: flags required fields, same address, and invalid/past dates; hasErrors detects route and item errors', () => {
      const required = blankErrors()
      applyRouteErrors(validEdits({ pickupAddress: '', pickupCity: '  ' }), required)
      expect(required.pickupAddress).toBe(t('customer.fieldRequired'))
      expect(required.pickupCity).toBe(t('customer.fieldRequired'))
      expect(hasErrors(required)).toBe(true)

      const emptyDate = blankErrors()
      applyRouteErrors(validEdits({ preferredPickupDate: '' }), emptyDate)
      expect(emptyDate.preferredPickupDate).toBe(t('customer.fieldRequired'))

      const same = blankErrors()
      applyRouteErrors(
        validEdits({
          pickupAddress: '  Same Street  ',
          destinationAddress: 'same street',
        }),
        same,
      )
      expect(same.destinationAddress).toBe(requestErrorText('same_address'))

      const past = blankErrors()
      applyRouteErrors(validEdits({ preferredPickupDate: '2026-11-20' }), past)
      expect(past.preferredPickupDate).toBe(requestErrorText('invalid_date'))

      const badFormat = blankErrors()
      applyRouteErrors(validEdits({ preferredPickupDate: '24-11-2026' }), badFormat)
      expect(badFormat.preferredPickupDate).toBe(requestErrorText('invalid_date'))

      const clean = blankErrors()
      applyRouteErrors(validEdits(), clean)
      expect(hasErrors(clean)).toBe(false)

      const itemErrors: FieldErrors = {
        items: { 'pkg-1': { lengthCm: t('customer.lengthInvalid') } },
      }
      expect(hasErrors(itemErrors)).toBe(true)
      expect(hasErrors({ items: { 'pkg-1': {} } })).toBe(false)
      expect(hasErrors({ packages: t('customer.packagesRequired'), items: {} })).toBe(true)
    })

    it('UT-M139: rejects the same pickup and destination city, including different case and spaces', () => {
      const same = blankErrors()
      applyRouteErrors(validEdits({ pickupCity: 'Riyadh', destinationCity: 'Riyadh' }), same)
      expect(same.destinationCity).toBe(requestErrorText('same_address'))
      expect(hasErrors(same)).toBe(true)

      const spaced = blankErrors()
      applyRouteErrors(validEdits({ pickupCity: '  riyadh ', destinationCity: 'RIYADH' }), spaced)
      expect(spaced.destinationCity).toBe(requestErrorText('same_address'))

      const different = blankErrors()
      applyRouteErrors(validEdits({ pickupCity: 'Riyadh', destinationCity: 'Jeddah' }), different)
      expect(different.destinationCity).toBeUndefined()
      expect(hasErrors(different)).toBe(false)
    })
  })

  describe('readPackage', () => {
    it('UT-M37: parses a valid draft and records field errors for empty, zero, and fractional values', () => {
      const okErrors = blankErrors()
      expect(readPackage(validDraft(), okErrors)).toEqual({
        description: 'Retail cartons',
        lengthCm: 60,
        widthCm: 40,
        heightCm: 40,
        weightKg: 18,
        quantity: 2,
      })
      expect(okErrors.items).toEqual({})

      const bad = blankErrors()
      expect(
        readPackage(
          validDraft({
            description: '   ',
            lengthCm: '0',
            widthCm: '-1',
            heightCm: 'abc',
            weightKg: '',
            quantity: '1.5',
          }),
          bad,
        ),
      ).toBeNull()
      expect(bad.items['pkg-1']?.description).toBe(t('customer.descriptionRequired'))
      expect(bad.items['pkg-1']?.lengthCm).toBe(t('customer.lengthInvalid'))
      expect(bad.items['pkg-1']?.widthCm).toBe(t('customer.widthInvalid'))
      expect(bad.items['pkg-1']?.heightCm).toBe(t('customer.heightInvalid'))
      expect(bad.items['pkg-1']?.weightKg).toBe(t('customer.weightInvalid'))
      expect(bad.items['pkg-1']?.quantity).toBe(t('customer.quantityInvalid'))
    })
  })

  describe('readForm', () => {
    beforeEach(() => {
      jest.useFakeTimers({ now: FROZEN_NOW })
    })

    afterEach(() => {
      jest.useRealTimers()
    })

    it('UT-M38: returns packages when valid, null when route/package errors block, and skips route checks when disabled', () => {
      const ok = readForm(validEdits(), [validDraft()], true)
      expect(ok.packages).toEqual([
        {
          description: 'Retail cartons',
          lengthCm: 60,
          widthCm: 40,
          heightCm: 40,
          weightKg: 18,
          quantity: 2,
        },
      ])
      expect(hasErrors(ok.errors)).toBe(false)

      const noPackages = readForm(validEdits(), [], true)
      expect(noPackages.packages).toBeNull()
      expect(noPackages.errors.packages).toBe(t('customer.packagesRequired'))

      const badRoute = readForm(validEdits({ pickupCity: '' }), [validDraft()], true)
      expect(badRoute.packages).toBeNull()
      expect(badRoute.errors.pickupCity).toBe(t('customer.fieldRequired'))

      const skipRoute = readForm(validEdits({ pickupCity: '' }), [validDraft()], false)
      expect(skipRoute.packages).not.toBeNull()
      expect(skipRoute.errors.pickupCity).toBeUndefined()

      const badPackage = readForm(validEdits(), [validDraft({ quantity: '0' })], true)
      expect(badPackage.packages).toBeNull()
      expect(badPackage.errors.items['pkg-1']?.quantity).toBe(t('customer.quantityInvalid'))
    })
  })

  describe('packageVolume / packageTotals', () => {
    it('UT-M39: computes volume in m³ and aggregates weight/volume/count across quantities', () => {
      // 100×50×40×1 cm³ = 200_000 cm³ = 0.2 m³
      expect(packageVolume(shipmentPackage())).toBeCloseTo(0.2)
      // quantity multiplies volume: 100×50×40×3 / 1e6 = 0.6
      expect(packageVolume(shipmentPackage({ quantity: 3 }))).toBeCloseTo(0.6)

      expect(packageTotals([])).toEqual({ count: 0, weightKg: 0, volumeM3: 0 })

      const totals = packageTotals([
        shipmentPackage({ id: 'a', weightKg: 10, quantity: 2 }),
        shipmentPackage({
          id: 'b',
          lengthCm: 50,
          widthCm: 40,
          heightCm: 20,
          weightKg: 5,
          quantity: 3,
        }),
      ])
      // weight: 10*2 + 5*3 = 35
      expect(totals.weightKg).toBe(35)
      // count: 2 + 3 = 5
      expect(totals.count).toBe(5)
      // volume: 0.4 + (50*40*20*3)/1e6 = 0.4 + 0.12 = 0.52
      expect(totals.volumeM3).toBeCloseTo(0.52)
    })
  })
})
