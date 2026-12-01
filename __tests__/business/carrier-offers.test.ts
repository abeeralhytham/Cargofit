import type { CreateCarrierOfferInput } from '@/lib/preview-carrier-offers'

type PreviewCarrierOffersModule = typeof import('@/lib/preview-carrier-offers')
type PreviewCompatibleModule = typeof import('@/lib/preview-compatible')
type PreviewTripsModule = typeof import('@/lib/preview-trips')
type OffersModule = typeof import('@/lib/queries/offers')
type CarrierVerificationModule = typeof import('@/lib/carrier-verification')

/** 2026-11-24 12:00 Asia/Riyadh — keeps createdAt deterministic. */
const FROZEN_NOW = new Date('2026-11-24T09:00:00.000Z')

const SEEDED_IDS = ['off-3001', 'off-3002', 'off-3003', 'off-3004'] as const

/**
 * Fresh offer, compatible, and trip stores.
 * preview-carrier-offers and preview-compatible keep session arrays.
 */
function loadCarrierOffers(): {
  offers: PreviewCarrierOffersModule
  compatible: PreviewCompatibleModule
  trips: PreviewTripsModule
} {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const offers = require('@/lib/preview-carrier-offers') as PreviewCarrierOffersModule
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const compatible = require('@/lib/preview-compatible') as PreviewCompatibleModule
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const trips = require('@/lib/preview-trips') as PreviewTripsModule
  return { offers, compatible, trips }
}

function loadOfferRules(): { canChangeOffer: OffersModule['canChangeOffer'] } {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/queries/offers') as OffersModule
}

function loadVerification(): CarrierVerificationModule {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/carrier-verification') as CarrierVerificationModule
}

function offerInput(overrides: Partial<CreateCarrierOfferInput> = {}): CreateCarrierOfferInput {
  return {
    requestId: 'CF-2050',
    refNo: 2050,
    tripId: 'tr-2001',
    pickupCity: 'Riyadh',
    destinationCity: 'Dammam',
    priceSar: 640,
    proposedPickupAt: '2026-11-25T08:00:00+03:00',
    ...overrides,
  }
}

describe('Carrier Offers', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: FROZEN_NOW })
  })

  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
    jest.clearAllMocks()
  })

  describe('listPreviewCarrierOffers', () => {
    it('UT-M66: returns every status newest-first, filters one status, and isolates returned copies', () => {
      const { listPreviewCarrierOffers } = loadCarrierOffers().offers

      expect(listPreviewCarrierOffers().map((row) => row.id)).toEqual([...SEEDED_IDS])
      expect(listPreviewCarrierOffers('all').map((row) => row.id)).toEqual([...SEEDED_IDS])
      expect(listPreviewCarrierOffers('pending').map((row) => row.id)).toEqual(['off-3001'])
      expect(listPreviewCarrierOffers('accepted').map((row) => row.id)).toEqual(['off-3002'])
      expect(listPreviewCarrierOffers('rejected').map((row) => row.id)).toEqual(['off-3003'])
      expect(listPreviewCarrierOffers('withdrawn').map((row) => row.id)).toEqual(['off-3004'])

      const listed = listPreviewCarrierOffers()
      listed[0]!.priceSar = 1
      expect(listPreviewCarrierOffers()[0]?.priceSar).toBe(950)
    })
  })

  describe('createPreviewCarrierOffer', () => {
    it('UT-M67: creates a pending offer with the next id and the frozen creation time', () => {
      const { createPreviewCarrierOffer, listPreviewCarrierOffers } = loadCarrierOffers().offers

      const created = createPreviewCarrierOffer(offerInput())

      expect(created).toMatchObject({
        id: 'off-3100',
        requestId: 'CF-2050',
        refNo: 2050,
        tripId: 'tr-2001',
        pickupCity: 'Riyadh',
        destinationCity: 'Dammam',
        priceSar: 640,
        proposedPickupAt: '2026-11-25T08:00:00+03:00',
        createdAt: FROZEN_NOW.toISOString(),
        status: 'pending',
      })
      expect(listPreviewCarrierOffers()[0]?.id).toBe('off-3100')
      expect(listPreviewCarrierOffers()).toHaveLength(5)
    })

    it('UT-M68: returns the existing pending offer for the same request and still stores a non-positive price', () => {
      const { createPreviewCarrierOffer, listPreviewCarrierOffers } = loadCarrierOffers().offers

      const duplicate = createPreviewCarrierOffer(offerInput({ requestId: 'CF-2103', priceSar: 1 }))
      expect(duplicate.id).toBe('off-3001')
      expect(duplicate.priceSar).toBe(950)
      expect(listPreviewCarrierOffers().filter((row) => row.requestId === 'CF-2103' && row.status === 'pending')).toHaveLength(1)
      expect(listPreviewCarrierOffers()).toHaveLength(4)

      const stored = createPreviewCarrierOffer(offerInput({ requestId: 'CF-2060', priceSar: 0 }))
      expect(stored.priceSar).toBe(0)
      expect(stored.status).toBe('pending')
      expect(stored.id).toBe('off-3100')
    })
  })

  describe('updatePreviewCarrierOffer', () => {
    it('UT-M69: updates price and pickup time on a pending offer', () => {
      const { updatePreviewCarrierOffer, listPreviewCarrierOffers } = loadCarrierOffers().offers
      const pickup = '2026-11-21T09:00:00+03:00'

      const updated = updatePreviewCarrierOffer('off-3001', { priceSar: 1000, proposedPickupAt: pickup })

      expect(updated).toMatchObject({
        id: 'off-3001',
        priceSar: 1000,
        proposedPickupAt: pickup,
        status: 'pending',
      })
      expect(listPreviewCarrierOffers('pending')[0]).toMatchObject({ priceSar: 1000, proposedPickupAt: pickup })
    })

    it('UT-M70: rejects non-positive prices, invalid dates, closed offers, and unknown ids without writing', () => {
      const { updatePreviewCarrierOffer, listPreviewCarrierOffers } = loadCarrierOffers().offers
      const validPickup = '2026-11-21T09:00:00+03:00'

      expect(updatePreviewCarrierOffer('off-3001', { priceSar: 0, proposedPickupAt: validPickup })).toBeNull()
      expect(updatePreviewCarrierOffer('off-3001', { priceSar: -5, proposedPickupAt: validPickup })).toBeNull()
      expect(updatePreviewCarrierOffer('off-3001', { priceSar: Number.NaN, proposedPickupAt: validPickup })).toBeNull()
      expect(updatePreviewCarrierOffer('off-3001', { priceSar: 10, proposedPickupAt: '' })).toBeNull()
      expect(updatePreviewCarrierOffer('off-3002', { priceSar: 10, proposedPickupAt: validPickup })).toBeNull()
      expect(updatePreviewCarrierOffer('off-3003', { priceSar: 10, proposedPickupAt: validPickup })).toBeNull()
      expect(updatePreviewCarrierOffer('off-3004', { priceSar: 10, proposedPickupAt: validPickup })).toBeNull()
      expect(updatePreviewCarrierOffer('off-missing', { priceSar: 10, proposedPickupAt: validPickup })).toBeNull()

      expect(listPreviewCarrierOffers().find((row) => row.id === 'off-3001')).toMatchObject({
        priceSar: 950,
        status: 'pending',
      })
      expect(listPreviewCarrierOffers().find((row) => row.id === 'off-3002')?.priceSar).toBe(720)
    })
  })

  describe('withdrawPreviewCarrierOffer', () => {
    it('UT-M71: withdraws a pending offer and clears the sent flag for that request', () => {
      const {
        offers: { withdrawPreviewCarrierOffer, listPreviewCarrierOffers },
        compatible: { previewOfferCase },
      } = loadCarrierOffers()

      expect(previewOfferCase('tr-2001', 'CF-2103').status).toBe('sent')

      const withdrawn = withdrawPreviewCarrierOffer('off-3001')

      expect(withdrawn).toMatchObject({ id: 'off-3001', status: 'withdrawn' })
      expect(listPreviewCarrierOffers('pending')).toEqual([])
      expect(previewOfferCase('tr-2001', 'CF-2103').status).toBe('open')
    })

    it('UT-M72: leaves accepted, rejected, withdrawn, and unknown offers unchanged', () => {
      const {
        offers: { withdrawPreviewCarrierOffer, listPreviewCarrierOffers },
        compatible: { previewOfferCase },
      } = loadCarrierOffers()

      expect(withdrawPreviewCarrierOffer('off-3002')).toBeNull()
      expect(withdrawPreviewCarrierOffer('off-3003')).toBeNull()
      expect(withdrawPreviewCarrierOffer('off-3004')).toBeNull()
      expect(withdrawPreviewCarrierOffer('off-missing')).toBeNull()

      expect(listPreviewCarrierOffers().find((row) => row.id === 'off-3002')?.status).toBe('accepted')
      expect(listPreviewCarrierOffers().find((row) => row.id === 'off-3001')?.status).toBe('pending')
      expect(previewOfferCase('tr-2001', 'CF-2103').status).toBe('sent')
    })
  })

  describe('canChangeOffer', () => {
    it('UT-M73: allows changes only while an offer is pending', () => {
      const { canChangeOffer } = loadOfferRules()

      expect(canChangeOffer('pending')).toBe(true)
      expect(canChangeOffer('accepted')).toBe(false)
      expect(canChangeOffer('rejected')).toBe(false)
      expect(canChangeOffer('withdrawn')).toBe(false)
    })
  })

  describe('isCarrierOfferAllowed', () => {
    it('UT-M74: allows an offer only for a verified license, otherwise follows the boolean flag', () => {
      const { isCarrierOfferAllowed } = loadVerification()

      expect(isCarrierOfferAllowed('verified', false)).toBe(true)
      expect(isCarrierOfferAllowed('verified', true)).toBe(true)
      expect(isCarrierOfferAllowed('pending', true)).toBe(false)
      expect(isCarrierOfferAllowed('pending', false)).toBe(false)
      expect(isCarrierOfferAllowed(undefined, true)).toBe(true)
      expect(isCarrierOfferAllowed(undefined, false)).toBe(false)
    })
  })

  describe('previewOfferCase', () => {
    it('UT-M75: classifies a request as open, sent, capacity, or incompatible', () => {
      const {
        compatible: { previewOfferCase },
        trips: { completePreviewTrip },
      } = loadCarrierOffers()

      expect(previewOfferCase('tr-2001', 'CF-2101').status).toBe('open')
      expect(previewOfferCase('tr-2001', 'CF-2103').status).toBe('sent')

      const capacity = previewOfferCase('tr-2001', 'CF-2193')
      if (capacity.status !== 'capacity' || !capacity.detail.trip) {
        throw new Error('CF-2193 should exceed the trip weight')
      }
      expect(capacity.detail.requestId).toBe('CF-2193')
      expect(capacity.detail.totalWeightKg).toBeGreaterThan(capacity.detail.trip.availableWeightKg)

      expect(previewOfferCase('tr-2001', 'CF-2191').status).toBe('incompatible')
      expect(previewOfferCase('tr-2001', 'CF-2192').status).toBe('incompatible')
      expect(previewOfferCase('tr-missing', 'CF-2101').status).toBe('incompatible')
      expect(previewOfferCase('tr-2001', 'CF-missing').status).toBe('incompatible')

      completePreviewTrip('tr-2001')
      expect(previewOfferCase('tr-2001', 'CF-2101').status).toBe('incompatible')
    })
  })

  describe('markPreviewOfferSent', () => {
    it('UT-M76: marks an open request sent and leaves sent, capacity, and unknown requests unchanged', () => {
      const { markPreviewOfferSent, previewOfferCase } = loadCarrierOffers().compatible

      const marked = markPreviewOfferSent('tr-2001', 'CF-2101')
      expect(marked.status).toBe('sent')
      if (marked.status === 'sent') {
        expect(marked.detail.offerSent).toBe(true)
      }
      expect(markPreviewOfferSent('tr-2001', 'CF-2101').status).toBe('sent')
      expect(previewOfferCase('tr-2001', 'CF-2101').status).toBe('sent')

      expect(markPreviewOfferSent('tr-2001', 'CF-2103').status).toBe('sent')
      const capacity = markPreviewOfferSent('tr-2001', 'CF-2193')
      expect(capacity.status).toBe('capacity')
      if (capacity.status === 'capacity') {
        expect(capacity.detail.offerSent).toBe(false)
      }
      expect(markPreviewOfferSent('tr-2001', 'CF-missing').status).toBe('incompatible')
    })
  })

  describe('clearPreviewOfferSent', () => {
    it('UT-M77: clears a sent request back to open and ignores an unknown request', () => {
      const { clearPreviewOfferSent, previewOfferCase } = loadCarrierOffers().compatible

      expect(previewOfferCase('tr-2001', 'CF-2103').status).toBe('sent')
      clearPreviewOfferSent('CF-2103')
      expect(previewOfferCase('tr-2001', 'CF-2103').status).toBe('open')

      expect(previewOfferCase('tr-2001', 'CF-2101').status).toBe('open')
      clearPreviewOfferSent('CF-missing')
      expect(previewOfferCase('tr-2001', 'CF-2101').status).toBe('open')
    })
  })
})
