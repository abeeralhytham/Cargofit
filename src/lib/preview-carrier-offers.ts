/**
 * Preview stand-in for carrier My Offers.
 * Session-only mock rows. Do not send these to Supabase.
 */

import { clearPreviewOfferSent } from '@/lib/preview-compatible'
import { getPreviewTrip } from '@/lib/preview-trips'
import { getPreviewVehicle } from '@/lib/preview-vehicles'

export type CarrierOfferStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn'

type StoredCarrierOffer = {
  id: string
  requestId: string
  refNo: number | null
  tripId: string
  pickupCity: string
  destinationCity: string
  priceSar: number
  proposedPickupAt: string
  createdAt: string
  status: CarrierOfferStatus
}

export type PreviewCarrierOffer = StoredCarrierOffer & {
  tripOriginCity: string
  tripDestinationCity: string
  tripDepartureAt: string
  tripPlate: string
}

export type CreateCarrierOfferInput = {
  requestId: string
  refNo: number | null
  tripId: string
  pickupCity: string
  destinationCity: string
  priceSar: number
  proposedPickupAt: string
}

const offers: StoredCarrierOffer[] = [
  {
    id: 'off-3001',
    requestId: 'CF-2103',
    refNo: 2103,
    tripId: 'tr-2001',
    pickupCity: 'Riyadh',
    destinationCity: 'Jeddah',
    priceSar: 950,
    proposedPickupAt: '2026-11-19T10:00:00+03:00',
    createdAt: '2026-11-12T09:30:00+03:00',
    status: 'pending',
  },
  {
    id: 'off-3002',
    requestId: 'CF-2050',
    refNo: 2050,
    tripId: 'tr-2001',
    pickupCity: 'Riyadh',
    destinationCity: 'Dammam',
    priceSar: 720,
    proposedPickupAt: '2026-11-10T08:00:00+03:00',
    createdAt: '2026-11-08T14:20:00+03:00',
    status: 'accepted',
  },
  {
    id: 'off-3003',
    requestId: 'CF-2042',
    refNo: 2042,
    tripId: 'tr-2001',
    pickupCity: 'Jeddah',
    destinationCity: 'Makkah',
    priceSar: 280,
    proposedPickupAt: '2026-11-06T11:00:00+03:00',
    createdAt: '2026-11-05T16:45:00+03:00',
    status: 'rejected',
  },
  {
    id: 'off-3004',
    requestId: 'CF-2031',
    refNo: 2031,
    tripId: 'tr-2001',
    pickupCity: 'Riyadh',
    destinationCity: 'Madinah',
    priceSar: 1100,
    proposedPickupAt: '2026-11-04T07:30:00+03:00',
    createdAt: '2026-11-03T12:10:00+03:00',
    status: 'withdrawn',
  },
]

let nextId = 3100

function copy(row: StoredCarrierOffer): PreviewCarrierOffer {
  const trip = getPreviewTrip(row.tripId)
  const plate = trip ? (getPreviewVehicle(trip.vehicleId)?.plateNumber ?? '') : ''
  return {
    ...row,
    tripOriginCity: trip?.originCity ?? '',
    tripDestinationCity: trip?.destinationCity ?? '',
    tripDepartureAt: trip?.departureAt ?? '',
    tripPlate: plate.trim(),
  }
}

function sortOffers(rows: PreviewCarrierOffer[]): PreviewCarrierOffer[] {
  return [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
}

export function listPreviewCarrierOffers(status?: CarrierOfferStatus | 'all'): PreviewCarrierOffer[] {
  const rows = status && status !== 'all' ? offers.filter((row) => row.status === status) : offers
  return sortOffers(rows.map(copy))
}

export function getPreviewCarrierOffer(id: string): PreviewCarrierOffer | null {
  const row = offers.find((item) => item.id === id)
  return row ? copy(row) : null
}

/** Creates a pending offer after Browse submit. Skips if a pending offer already exists for the request. */
export function createPreviewCarrierOffer(input: CreateCarrierOfferInput): PreviewCarrierOffer {
  const existing = offers.find((row) => row.requestId === input.requestId && row.status === 'pending')
  if (existing) {
    return copy(existing)
  }
  const row: StoredCarrierOffer = {
    id: `off-${nextId++}`,
    requestId: input.requestId,
    refNo: input.refNo,
    tripId: input.tripId,
    pickupCity: input.pickupCity,
    destinationCity: input.destinationCity,
    priceSar: input.priceSar,
    proposedPickupAt: input.proposedPickupAt,
    createdAt: new Date().toISOString(),
    status: 'pending',
  }
  offers.unshift(row)
  return copy(row)
}

/** Update price and pickup on a pending offer. Other statuses stay unchanged. */
export function updatePreviewCarrierOffer(
  id: string,
  edits: { priceSar: number; proposedPickupAt: string },
): PreviewCarrierOffer | null {
  const row = offers.find((item) => item.id === id)
  if (!row || row.status !== 'pending') {
    return null
  }
  if (!(edits.priceSar > 0) || Number.isNaN(new Date(edits.proposedPickupAt).getTime())) {
    return null
  }
  row.priceSar = edits.priceSar
  row.proposedPickupAt = edits.proposedPickupAt
  return copy(row)
}

/** Withdraw a pending offer and reopen the request for Browse. */
export function withdrawPreviewCarrierOffer(id: string): PreviewCarrierOffer | null {
  const row = offers.find((item) => item.id === id)
  if (!row || row.status !== 'pending') {
    return null
  }
  row.status = 'withdrawn'
  clearPreviewOfferSent(row.requestId)
  return copy(row)
}
