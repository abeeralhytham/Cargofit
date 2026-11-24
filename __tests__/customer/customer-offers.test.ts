import { t } from '@/lib/i18n'
import type { MockOffer, MockOfferAvailability, MockOfferStatus } from '@/lib/preview-offers'

type PreviewOffersModule = typeof import('@/lib/preview-offers')
type CustomerOffersHelpers = typeof import('@/lib/customer-offers')

function mockOffer(overrides: Partial<MockOffer> & Pick<MockOffer, 'id'>): MockOffer {
  return {
    carrierName: 'Carrier',
    vehicleType: 'Box truck',
    priceSar: 500,
    proposedPickupAt: '2026-10-19T14:00:00+03:00',
    status: 'pending',
    availability: 'available',
    ...overrides,
  }
}

/** Fresh preview-offers session store for mutation tests. */
function loadPreviewOffers(): PreviewOffersModule {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/preview-offers') as PreviewOffersModule
}

function loadCustomerOfferHelpers(): CustomerOffersHelpers {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/customer-offers') as CustomerOffersHelpers
}

describe('Customer Offers', () => {
  describe('sortOffersByPrice', () => {
    it('UT-M28: sorts by ascending price, breaks ties by id, and leaves empty lists empty', () => {
      const { sortOffersByPrice } = loadPreviewOffers()

      expect(sortOffersByPrice([])).toEqual([])

      const single = [mockOffer({ id: 'only', priceSar: 100 })]
      expect(sortOffersByPrice(single).map((row) => row.id)).toEqual(['only'])
      expect(single[0]?.id).toBe('only')

      const unsorted = [
        mockOffer({ id: 'o-high', priceSar: 820 }),
        mockOffer({ id: 'o-mid', priceSar: 690 }),
        mockOffer({ id: 'o-low', priceSar: 540 }),
      ]
      expect(sortOffersByPrice(unsorted).map((row) => row.id)).toEqual(['o-low', 'o-mid', 'o-high'])
      expect(unsorted.map((row) => row.id)).toEqual(['o-high', 'o-mid', 'o-low'])

      const ties = [
        mockOffer({ id: 'o-b', priceSar: 500 }),
        mockOffer({ id: 'o-a', priceSar: 500 }),
        mockOffer({ id: 'o-c', priceSar: 500 }),
      ]
      expect(sortOffersByPrice(ties).map((row) => row.id)).toEqual(['o-a', 'o-b', 'o-c'])
    })
  })

  describe('acceptMockOffer', () => {
    it('UT-M29: accepts a pending available offer, marks peer availables unavailable, and returns price-sorted rows', () => {
      const { acceptMockOffer } = loadPreviewOffers()

      const next = acceptMockOffer('CF-104821', 'o-821-a')
      const accepted = next.find((row) => row.id === 'o-821-a')
      const peer = next.find((row) => row.id === 'o-821-c')
      const capacity = next.find((row) => row.id === 'o-821-b')

      expect(accepted?.status).toBe('accepted')
      expect(accepted?.availability).toBe('available')
      expect(peer?.status).toBe('pending')
      expect(peer?.availability).toBe('unavailable')
      expect(capacity?.status).toBe('pending')
      expect(capacity?.availability).toBe('insufficient_capacity')
      expect(next.map((row) => row.id)).toEqual(['o-821-a', 'o-821-b', 'o-821-c'])
    })

    it('UT-M30: rejects already accepted, capacity-blocked, unavailable, and missing offers', () => {
      const { acceptMockOffer } = loadPreviewOffers()

      expect(() => acceptMockOffer('CF-104744', 'o-744-a')).toThrow('unavailable')
      expect(() => acceptMockOffer('CF-104821', 'o-821-b')).toThrow('unavailable')
      expect(() => acceptMockOffer('CF-104102', 'o-102-b')).toThrow('unavailable')
      expect(() => acceptMockOffer('CF-104821', 'missing-offer')).toThrow('unavailable')
      expect(() => acceptMockOffer('CF-NO-SEED', 'o-any')).toThrow('unavailable')
    })
  })

  describe('canAccept', () => {
    it('UT-M31: allows accept only for pending+available and denies every other status/availability pair', () => {
      const { canAccept } = loadCustomerOfferHelpers()

      expect(canAccept(mockOffer({ id: 'ok', status: 'pending', availability: 'available' }))).toBe(
        true,
      )

      const denied: Array<{ status: MockOfferStatus; availability: MockOfferAvailability }> = [
        { status: 'pending', availability: 'unavailable' },
        { status: 'pending', availability: 'insufficient_capacity' },
        { status: 'accepted', availability: 'available' },
        { status: 'accepted', availability: 'unavailable' },
        { status: 'accepted', availability: 'insufficient_capacity' },
      ]

      for (const combo of denied) {
        expect(canAccept(mockOffer({ id: `${combo.status}-${combo.availability}`, ...combo }))).toBe(
          false,
        )
      }
    })
  })

  describe('availabilityText', () => {
    it('UT-M32: returns capacity/unavailable copy and null when the offer is available', () => {
      const { availabilityText } = loadCustomerOfferHelpers()

      expect(
        availabilityText(
          mockOffer({ id: 'cap', availability: 'insufficient_capacity' }),
        ),
      ).toBe(t('customer.offerCapacity'))

      expect(
        availabilityText(mockOffer({ id: 'gone', availability: 'unavailable' })),
      ).toBe(t('customer.offerUnavailable'))

      expect(availabilityText(mockOffer({ id: 'ok', availability: 'available' }))).toBeNull()
      expect(
        availabilityText(
          mockOffer({ id: 'accepted-ok', status: 'accepted', availability: 'available' }),
        ),
      ).toBeNull()
    })
  })
})
