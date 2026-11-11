/**
 * Local offer rows for the customer comparison screen.
 * These are not database records. Do not send them to Supabase.
 * Accepting an offer updates this session store only.
 */

export type MockOfferStatus = 'pending' | 'accepted'
export type MockOfferAvailability = 'available' | 'unavailable' | 'insufficient_capacity'

export type MockOffer = {
  id: string
  carrierName: string
  vehicleType: string
  priceSar: number
  proposedPickupAt: string
  status: MockOfferStatus
  availability: MockOfferAvailability
}

/** First load of this preview request fails once so the error state can be tried. */
const ERROR_ONCE_REQUEST_ID = 'CF-104655'
const LOAD_MS = 350

const seedOffers: Record<string, MockOffer[]> = {
  'CF-104821': [
    offer('o-821-c', 'Fahad Alotaibi', 'Flatbed', 820, '2026-10-20T09:00:00+03:00', 'pending', 'available'),
    offer('o-821-a', 'Sara Alharbi', 'Box truck', 540, '2026-10-19T14:00:00+03:00', 'pending', 'available'),
    offer('o-821-b', 'Omar Alqahtani', 'Van', 690, '2026-10-19T11:00:00+03:00', 'pending', 'insufficient_capacity'),
  ],
  'CF-104744': [
    offer('o-744-a', 'Nora Alsaleh', 'Box truck', 480, '2026-10-16T10:00:00+03:00', 'accepted', 'available'),
  ],
  'CF-104510': [
    offer('o-510-a', 'Omar Alqahtani', 'Flatbed', 610, '2026-10-14T08:30:00+03:00', 'accepted', 'available'),
  ],
  'CF-104655': [
    offer('o-655-a', 'Sara Alharbi', 'Box truck', 450, '2026-10-13T16:00:00+03:00', 'accepted', 'available'),
  ],
  'CF-104102': [
    offer('o-102-b', 'Fahad Alotaibi', 'Van', 390, '2026-10-04T12:00:00+03:00', 'pending', 'unavailable'),
    offer('o-102-a', 'Nora Alsaleh', 'Box truck', 320, '2026-10-03T09:00:00+03:00', 'accepted', 'available'),
  ],
}

const sessionOffers = new Map<string, MockOffer[]>()
const errorShown = new Set<string>()

function offer(
  id: string,
  carrierName: string,
  vehicleType: string,
  priceSar: number,
  proposedPickupAt: string,
  status: MockOfferStatus,
  availability: MockOfferAvailability,
): MockOffer {
  return { id, carrierName, vehicleType, priceSar, proposedPickupAt, status, availability }
}

function copyOffer(row: MockOffer): MockOffer {
  return { ...row }
}

export function sortOffersByPrice(rows: MockOffer[]): MockOffer[] {
  return [...rows].sort((left, right) => left.priceSar - right.priceSar || left.id.localeCompare(right.id))
}

function rowsFor(requestId: string): MockOffer[] {
  const existing = sessionOffers.get(requestId)
  if (existing) {
    return existing
  }
  const seeded = (seedOffers[requestId] ?? []).map(copyOffer)
  sessionOffers.set(requestId, seeded)
  return seeded
}

export function loadMockOffers(requestId: string): Promise<MockOffer[]> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (requestId === ERROR_ONCE_REQUEST_ID && !errorShown.has(requestId)) {
        errorShown.add(requestId)
        reject(new Error('mock_offers_failed'))
        return
      }
      resolve(sortOffersByPrice(rowsFor(requestId).map(copyOffer)))
    }, LOAD_MS)
  })
}

export function acceptMockOffer(requestId: string, offerId: string): MockOffer[] {
  const current = rowsFor(requestId)
  const target = current.find((row) => row.id === offerId)
  if (!target || target.status !== 'pending' || target.availability !== 'available') {
    throw new Error('unavailable')
  }
  const next = current.map((row) => {
    if (row.id === offerId) {
      return { ...row, status: 'accepted' as const }
    }
    if (row.status === 'pending' && row.availability === 'available') {
      return { ...row, availability: 'unavailable' as const }
    }
    return row
  })
  sessionOffers.set(requestId, next)
  return sortOffersByPrice(next.map(copyOffer))
}
