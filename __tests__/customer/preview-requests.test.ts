import type { NewPackageInput } from '@/lib/queries/packages'
import type { CustomerRequestSummary, RequestEdits } from '@/lib/queries/requests'

type PreviewRequestsModule = typeof import('@/lib/preview-requests')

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

function validPackage(overrides: Partial<NewPackageInput> = {}): NewPackageInput {
  return {
    description: 'Retail cartons',
    lengthCm: 60,
    widthCm: 40,
    heightCm: 40,
    weightKg: 18,
    quantity: 2,
    ...overrides,
  }
}

function summary(
  id: string,
  status: CustomerRequestSummary['status'],
): CustomerRequestSummary {
  return {
    id,
    refNo: 104900,
    pickupCity: 'Riyadh',
    destinationCity: 'Jeddah',
    preferredPickupDate: '2026-12-01',
    status,
    offersCount: 0,
  }
}

/** Fresh module state for every test — preview stores are session singletons. */
function loadPreviewRequests(): PreviewRequestsModule {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/preview-requests') as PreviewRequestsModule
}

describe('Customer Request Management (preview-requests)', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: FROZEN_NOW })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  describe('pickCurrentRequestId', () => {
    it('UT-M17: prefers in_transit→picked_up→confirmed→offered→open, else first row or null', () => {
      const { pickCurrentRequestId } = loadPreviewRequests()

      expect(pickCurrentRequestId([])).toBeNull()

      expect(
        pickCurrentRequestId([
          summary('A', 'delivered'),
          summary('B', 'cancelled'),
        ]),
      ).toBe('A')

      expect(
        pickCurrentRequestId([
          summary('open-1', 'open'),
          summary('offered-1', 'offered'),
          summary('confirmed-1', 'confirmed'),
          summary('picked-1', 'picked_up'),
          summary('transit-1', 'in_transit'),
        ]),
      ).toBe('transit-1')

      expect(
        pickCurrentRequestId([
          summary('open-1', 'open'),
          summary('offered-1', 'offered'),
          summary('confirmed-1', 'confirmed'),
          summary('picked-1', 'picked_up'),
        ]),
      ).toBe('picked-1')

      expect(
        pickCurrentRequestId([
          summary('open-1', 'open'),
          summary('offered-1', 'offered'),
          summary('confirmed-1', 'confirmed'),
        ]),
      ).toBe('confirmed-1')

      expect(
        pickCurrentRequestId([summary('open-1', 'open'), summary('offered-1', 'offered')]),
      ).toBe('offered-1')

      expect(pickCurrentRequestId([summary('open-1', 'open')])).toBe('open-1')
    })
  })

  describe('createPreviewRequest (+ nextPreviewId)', () => {
    it('UT-M18: creates an open request with packages, new CF id via nextPreviewId, and newest-first order', () => {
      const {
        createPreviewRequest,
        getPreviewCustomerRequests,
        getPreviewRequestDetail,
        getPreviewShipmentTracking,
      } = loadPreviewRequests()

      const created = createPreviewRequest(validEdits(), [validPackage(), validPackage({ description: 'Sample' })])

      // Seed highest id is CF-104900 → nextPreviewId yields CF-104901
      expect(created.id).toBe('CF-104901')
      expect(created.status).toBe('open')
      expect(created.offersCount).toBe(0)
      expect(created.cancellation).toBeNull()
      expect(created.packages).toHaveLength(2)
      expect(created.packages[0]?.id).toBe('CF-104901-p1')
      expect(created.packages[1]?.id).toBe('CF-104901-p2')
      expect(getPreviewCustomerRequests()[0]?.id).toBe('CF-104901')
      expect(getPreviewRequestDetail('CF-104901')?.pickupCity).toBe('Riyadh')
      expect(getPreviewShipmentTracking('CF-104901')?.events).toEqual([])

      const second = createPreviewRequest(validEdits({ preferredPickupDate: '2026-12-05' }), [
        validPackage({ description: 'Second load' }),
      ])
      expect(second.id).toBe('CF-104902')
      expect(getPreviewCustomerRequests()[0]?.id).toBe('CF-104902')
    })

    it('UT-M19: rejects invalid edits, empty packages, and invalid package lines', () => {
      const { createPreviewRequest } = loadPreviewRequests()

      expect(() => createPreviewRequest(validEdits({ pickupCity: '' }), [validPackage()])).toThrow(
        'missing',
      )
      expect(() =>
        createPreviewRequest(
          validEdits({
            pickupAddress: 'Same Street',
            destinationAddress: 'same street',
          }),
          [validPackage()],
        ),
      ).toThrow('same_address')
      expect(() =>
        createPreviewRequest(validEdits({ preferredPickupDate: '2026-11-20' }), [validPackage()]),
      ).toThrow('invalid_date')
      expect(() => createPreviewRequest(validEdits(), [])).toThrow('packages_required')
      expect(() =>
        createPreviewRequest(validEdits(), [validPackage({ description: '   ' })]),
      ).toThrow('package_description')
      expect(() => createPreviewRequest(validEdits(), [validPackage({ lengthCm: 0 })])).toThrow(
        'package_size',
      )
      expect(() => createPreviewRequest(validEdits(), [validPackage({ weightKg: -1 })])).toThrow(
        'package_weight',
      )
      expect(() => createPreviewRequest(validEdits(), [validPackage({ quantity: 0 })])).toThrow(
        'package_quantity',
      )
    })
  })

  describe('updatePreviewRequest', () => {
    it('UT-M20: updates an open request and trims stored field values', () => {
      const { updatePreviewRequest, getPreviewRequestDetail } = loadPreviewRequests()

      const updated = updatePreviewRequest(
        'CF-104900',
        validEdits({
          pickupAddress: '  New Pickup St  ',
          pickupCity: '  Dammam  ',
          destinationAddress: '  New Dest Ave  ',
          destinationCity: '  Jeddah  ',
          preferredPickupDate: '  2026-12-10  ',
        }),
      )

      expect(updated.pickupAddress).toBe('New Pickup St')
      expect(updated.pickupCity).toBe('Dammam')
      expect(updated.destinationAddress).toBe('New Dest Ave')
      expect(updated.destinationCity).toBe('Jeddah')
      expect(updated.preferredPickupDate).toBe('2026-12-10')
      expect(updated.status).toBe('open')
      expect(getPreviewRequestDetail('CF-104900')?.pickupCity).toBe('Dammam')
    })

    it('UT-M21: rejects non-open status, invalid edits, and unknown ids', () => {
      const { updatePreviewRequest } = loadPreviewRequests()

      expect(() => updatePreviewRequest('CF-104821', validEdits())).toThrow('edit_only_open')
      expect(() => updatePreviewRequest('CF-104744', validEdits())).toThrow('edit_only_open')
      expect(() => updatePreviewRequest('CF-104900', validEdits({ pickupCity: '' }))).toThrow(
        'missing',
      )
      expect(() =>
        updatePreviewRequest('CF-104900', validEdits({ preferredPickupDate: '2026-11-01' })),
      ).toThrow('invalid_date')
      expect(() => updatePreviewRequest('CF-DOES-NOT-EXIST', validEdits())).toThrow('not_found')
    })
  })

  describe('reopenPreviewRequest', () => {
    it('UT-M22: reopens an offered request, clears offers count, and resets tracking', () => {
      const { reopenPreviewRequest, getPreviewRequestDetail, getPreviewShipmentTracking } =
        loadPreviewRequests()

      const before = getPreviewShipmentTracking('CF-104821')
      expect(before?.events.some((event) => event.status === 'offered')).toBe(true)

      const reopened = reopenPreviewRequest('CF-104821')
      expect(reopened.status).toBe('open')
      expect(reopened.offersCount).toBe(0)
      expect(getPreviewRequestDetail('CF-104821')?.status).toBe('open')

      const after = getPreviewShipmentTracking('CF-104821')
      expect(after?.events).toEqual([])
      expect(after?.carrier).toBeNull()
      expect(after?.transportDocument).toBeNull()
    })

    it('UT-M23: rejects reopen when status is not offered or the id is missing', () => {
      const { reopenPreviewRequest } = loadPreviewRequests()

      expect(() => reopenPreviewRequest('CF-104900')).toThrow('reopen_only_offered')
      expect(() => reopenPreviewRequest('CF-104744')).toThrow('reopen_only_offered')
      expect(() => reopenPreviewRequest('CF-MISSING')).toThrow('not_found')
    })
  })

  describe('cancelPreviewRequest', () => {
    it('UT-M24: cancels allowable requests and stores free or late cancellation windows', () => {
      const {
        cancelPreviewRequest,
        createPreviewRequest,
        getPreviewRequestDetail,
        getPreviewShipmentTracking,
      } = loadPreviewRequests()

      // Seed open request with past preferred pickup → late relative to frozen now
      const lateCancel = cancelPreviewRequest('CF-104900')
      expect(lateCancel.status).toBe('cancelled')
      expect(lateCancel.cancellation).toBe('late')
      expect(getPreviewRequestDetail('CF-104900')?.status).toBe('cancelled')
      expect(
        getPreviewShipmentTracking('CF-104900')?.events.some((event) => event.status === 'cancelled'),
      ).toBe(true)

      // Fresh request with future pickup → free window
      const fresh = createPreviewRequest(validEdits({ preferredPickupDate: '2026-12-20' }), [
        validPackage(),
      ])
      const freeCancel = cancelPreviewRequest(fresh.id)
      expect(freeCancel.status).toBe('cancelled')
      expect(freeCancel.cancellation).toBe('free')
    })

    it('UT-M25: rejects cancel after pickup and for unknown ids', () => {
      const { cancelPreviewRequest } = loadPreviewRequests()

      expect(() => cancelPreviewRequest('CF-104510')).toThrow('cancel_closed')
      expect(() => cancelPreviewRequest('CF-104655')).toThrow('cancel_closed')
      expect(() => cancelPreviewRequest('CF-104102')).toThrow('cancel_closed')
      expect(() => cancelPreviewRequest('CF-MISSING')).toThrow('not_found')
    })
  })

  describe('acceptPreviewShipmentOffer', () => {
    it('UT-M26: accepts a pending available offer and confirms the offered request with carrier tracking', () => {
      const {
        acceptPreviewShipmentOffer,
        getPreviewRequestDetail,
        getPreviewShipmentTracking,
      } = loadPreviewRequests()

      const offers = acceptPreviewShipmentOffer('CF-104821', 'o-821-a')
      const accepted = offers.find((offer) => offer.id === 'o-821-a')
      expect(accepted?.status).toBe('accepted')
      expect(offers.filter((offer) => offer.status === 'pending' && offer.availability === 'available')).toHaveLength(
        0,
      )

      const request = getPreviewRequestDetail('CF-104821')
      expect(request?.status).toBe('confirmed')
      expect(request?.offersCount).toBe(offers.length)

      const tracking = getPreviewShipmentTracking('CF-104821')
      expect(tracking?.events.some((event) => event.status === 'offered')).toBe(true)
      expect(tracking?.events.some((event) => event.status === 'confirmed')).toBe(true)
      expect(tracking?.carrier).toEqual({
        name: 'Sara Alharbi',
        phone: '+966501234567',
        vehicleType: 'Box truck',
      })
    })

    it('UT-M27: rejects unavailable offers and leaves an open request without offers unchanged in status path', () => {
      const { acceptPreviewShipmentOffer, getPreviewRequestDetail } = loadPreviewRequests()

      expect(() => acceptPreviewShipmentOffer('CF-104821', 'o-821-b')).toThrow('unavailable')
      expect(() => acceptPreviewShipmentOffer('CF-104821', 'missing-offer')).toThrow('unavailable')
      expect(() => acceptPreviewShipmentOffer('CF-104900', 'o-anything')).toThrow('unavailable')
      expect(getPreviewRequestDetail('CF-104900')?.status).toBe('open')
    })
  })
})
