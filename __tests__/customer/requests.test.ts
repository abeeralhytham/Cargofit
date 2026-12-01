import {
  canCancelRequest,
  canEditRequest,
  canReopenRequest,
  cancellationWindow,
  riyadhToday,
  validateRequestEdits,
  type RequestEdits,
  type RequestStatus,
} from '@/lib/queries/requests'

const NON_EDITABLE: RequestStatus[] = [
  'offered',
  'confirmed',
  'picked_up',
  'in_transit',
  'delivered',
  'cancelled',
]

const NON_REOPENABLE: RequestStatus[] = [
  'open',
  'confirmed',
  'picked_up',
  'in_transit',
  'delivered',
  'cancelled',
]

const CANCEL_ALLOWED: RequestStatus[] = ['open', 'offered', 'confirmed']
const CANCEL_BLOCKED: RequestStatus[] = ['picked_up', 'in_transit', 'delivered', 'cancelled']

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

describe('riyadhToday', () => {
  it('UT-M01: formats Asia/Riyadh calendar days across midday and midnight boundaries', () => {
    // 2026-11-24 12:00 Riyadh = 09:00 UTC
    expect(riyadhToday(new Date('2026-11-24T09:00:00.000Z'))).toBe('2026-11-24')
    // 2026-11-24 00:00 Riyadh = 2026-11-23 21:00 UTC
    expect(riyadhToday(new Date('2026-11-23T21:00:00.000Z'))).toBe('2026-11-24')
    // 2026-11-23 23:59:59 Riyadh = 2026-11-23 20:59:59 UTC
    expect(riyadhToday(new Date('2026-11-23T20:59:59.000Z'))).toBe('2026-11-23')
  })
})

describe('canEditRequest', () => {
  it('UT-M02: allows edit only for open and denies every other request status', () => {
    expect(canEditRequest('open')).toBe(true)
    for (const status of NON_EDITABLE) {
      expect(canEditRequest(status)).toBe(false)
    }
  })
})

describe('canReopenRequest', () => {
  it('UT-M03: allows reopen only for offered and denies every other request status', () => {
    expect(canReopenRequest('offered')).toBe(true)
    for (const status of NON_REOPENABLE) {
      expect(canReopenRequest(status)).toBe(false)
    }
  })
})

describe('canCancelRequest', () => {
  it('UT-M04: allows cancel for open/offered/confirmed and denies post-pickup statuses', () => {
    for (const status of CANCEL_ALLOWED) {
      expect(canCancelRequest(status)).toBe(true)
    }
    for (const status of CANCEL_BLOCKED) {
      expect(canCancelRequest(status)).toBe(false)
    }
  })
})

describe('cancellationWindow', () => {
  // preferred pickup 2026-11-25 → appointment 2026-11-25T00:00+03 → cutoff 2026-11-24T00:00+03
  const preferredPickupDate = '2026-11-25'
  const cutoff = new Date('2026-11-24T00:00:00+03:00')

  it('UT-M05: returns closed for every status that cannot be cancelled', () => {
    for (const status of CANCEL_BLOCKED) {
      expect(cancellationWindow(status, preferredPickupDate, cutoff)).toBe('closed')
    }
  })

  it('UT-M06: returns free before and at the 24h cutoff, late after it', () => {
    const beforeCutoff = new Date(cutoff.getTime() - 1)
    const afterCutoff = new Date(cutoff.getTime() + 1)

    expect(cancellationWindow('open', preferredPickupDate, beforeCutoff)).toBe('free')
    expect(cancellationWindow('offered', preferredPickupDate, cutoff)).toBe('free')
    expect(cancellationWindow('confirmed', preferredPickupDate, afterCutoff)).toBe('late')
  })

  it('UT-M07: returns late for unparseable dates and free when a longer timestamp still starts with YYYY-MM-DD', () => {
    expect(cancellationWindow('open', 'not-a-date', cutoff)).toBe('late')
    expect(
      cancellationWindow('open', '2026-11-25T15:30:00+03:00', new Date(cutoff.getTime() - 60_000)),
    ).toBe('free')
  })
})

describe('validateRequestEdits', () => {
  beforeEach(() => {
    // Freeze "today" in Riyadh to 2026-11-24 (09:00 UTC = 12:00 Riyadh).
    jest.useFakeTimers({ now: new Date('2026-11-24T09:00:00.000Z') })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('UT-M08: accepts valid edits for future and today pickup dates, including trimmed fields', () => {
    expect(validateRequestEdits(validEdits())).toBeNull()
    expect(validateRequestEdits(validEdits({ preferredPickupDate: '2026-11-24' }))).toBeNull()
    expect(
      validateRequestEdits(
        validEdits({
          pickupAddress: '  Al Olaya, Riyadh  ',
          pickupCity: '  Riyadh  ',
          destinationAddress: '  Al Hamra, Jeddah  ',
          destinationCity: '  Jeddah  ',
          preferredPickupDate: '  2026-12-01  ',
        }),
      ),
    ).toBeNull()
  })

  it('UT-M09: returns missing for blank or whitespace-only required fields', () => {
    expect(validateRequestEdits(validEdits({ pickupCity: '' }))).toBe('missing')
    expect(validateRequestEdits(validEdits({ destinationAddress: '   ' }))).toBe('missing')
  })

  it('UT-M10: returns same_address when pickup and destination match ignoring case and trim', () => {
    expect(
      validateRequestEdits(
        validEdits({
          pickupAddress: '  Same Street 12  ',
          destinationAddress: 'same street 12',
        }),
      ),
    ).toBe('same_address')
  })

  it('UT-M11: returns invalid_date for bad format and for a date before Riyadh today', () => {
    expect(validateRequestEdits(validEdits({ preferredPickupDate: '24/11/2026' }))).toBe(
      'invalid_date',
    )
    expect(validateRequestEdits(validEdits({ preferredPickupDate: '2026-11-23' }))).toBe(
      'invalid_date',
    )
  })

  it('UT-M140: rejects the same pickup and destination city, including different case and spaces', () => {
    expect(validateRequestEdits(validEdits({ pickupCity: 'Dammam', destinationCity: 'Dammam' }))).toBe(
      'same_address',
    )
    expect(
      validateRequestEdits(validEdits({ pickupCity: '  jeddah ', destinationCity: 'Jeddah' })),
    ).toBe('same_address')
    expect(validateRequestEdits(validEdits({ pickupCity: 'Riyadh', destinationCity: 'Khobar' }))).toBeNull()
  })
})
