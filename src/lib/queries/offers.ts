/**
 * offers — carrier insert, customer comparison, accept, and withdraw.
 *
 * There is no create RPC. Insert only:
 *   request_id, carrier_id, trip_id, price_sar, proposed_pickup_at.
 * The on_offer_created trigger checks the request, the trip, the fit,
 * and the pickup time, then moves an 'open' request to 'offered'.
 * Unique index one_pending_offer_per_carrier: one pending offer per
 * carrier per request. Other carriers may also have a pending offer.
 * While status is 'pending', the carrier may update only price_sar and
 * proposed_pickup_at. Do not write status from the client.
 *
 * supabase.rpc('get_offers', { p_request })
 *   Returns offer_id, carrier_name, carrier_phone, vehicle_type, price_sar,
 *   proposed_pickup_at, status. Only pending and accepted, ordered by price.
 * supabase.rpc('accept_offer', { p_offer })
 * supabase.rpc('withdraw_offer', { p_offer })
 *
 * Do not call Supabase in preview mode.
 * Preview rows live in src/lib/preview-carrier-offers.ts.
 */

import { supabase } from '@/lib/supabase'

export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn'

export type CarrierOffer = {
  id: string
  requestId: string
  tripId: string
  pickupCity: string
  destinationCity: string
  priceSar: number
  proposedPickupAt: string
  createdAt: string
  status: OfferStatus
}

export type OfferEdits = {
  priceSar: number
  proposedPickupAt: string
}

const OFFER_COLUMNS = 'id, request_id, trip_id, price_sar, proposed_pickup_at, created_at, status'

export function canChangeOffer(status: OfferStatus): boolean {
  return status === 'pending'
}

function assertRealCarrier(carrierId: string) {
  if (carrierId === 'preview') {
    throw new Error('Preview data must not be loaded from Supabase')
  }
  if (carrierId.trim() === '') {
    throw new Error('A signed-in carrier is required')
  }
}

function assertOfferId(offerId: string) {
  if (offerId.trim() === '') {
    throw new Error('not_found')
  }
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function readNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function isOfferStatus(value: unknown): value is OfferStatus {
  return value === 'pending' || value === 'accepted' || value === 'rejected' || value === 'withdrawn'
}

function relatedRecord(value: unknown): Record<string, unknown> | null {
  const row = Array.isArray(value) ? value[0] : value
  return row && typeof row === 'object' ? (row as Record<string, unknown>) : null
}

function parseOffer(value: unknown): CarrierOffer | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  const priceSar = readNumber(row.price_sar)
  if (typeof row.id !== 'string' || priceSar === null || !isOfferStatus(row.status)) {
    return null
  }
  const request = relatedRecord(row.shipment_requests)
  return {
    id: row.id,
    requestId: readText(row.request_id),
    tripId: readText(row.trip_id),
    pickupCity: readText(request?.pickup_city),
    destinationCity: readText(request?.destination_city),
    priceSar,
    proposedPickupAt: readText(row.proposed_pickup_at),
    createdAt: readText(row.created_at),
    status: row.status,
  }
}

function parseOffers(data: unknown): CarrierOffer[] {
  if (!Array.isArray(data)) {
    return []
  }
  return data.flatMap((row) => {
    const parsed = parseOffer(row)
    return parsed ? [parsed] : []
  })
}

async function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  return supabase
}

async function cityByRequest(requestIds: string[]): Promise<Map<string, { pickup: string; destination: string }>> {
  const cities = new Map<string, { pickup: string; destination: string }>()
  const client = await requireClient()
  const unique = [...new Set(requestIds.filter((id) => id.trim() !== ''))]
  if (unique.length === 0) {
    return cities
  }
  const { data, error } = await client
    .from('shipment_requests')
    .select('id, pickup_city, destination_city')
    .in('id', unique)
  if (error || !Array.isArray(data)) {
    return cities
  }
  for (const row of data) {
    if (!row || typeof row !== 'object') {
      continue
    }
    const record = row as Record<string, unknown>
    if (typeof record.id !== 'string') {
      continue
    }
    cities.set(record.id, {
      pickup: readText(record.pickup_city),
      destination: readText(record.destination_city),
    })
  }
  return cities
}

function withCities(rows: CarrierOffer[], cities: Map<string, { pickup: string; destination: string }>): CarrierOffer[] {
  return rows.map((row) => {
    const city = cities.get(row.requestId)
    if (!city || (row.pickupCity !== '' && row.destinationCity !== '')) {
      return row
    }
    return {
      ...row,
      pickupCity: row.pickupCity || city.pickup,
      destinationCity: row.destinationCity || city.destination,
    }
  })
}

/** Offers submitted by this carrier. RLS is the second guard. */
export async function listCarrierOffers(carrierId: string, status?: OfferStatus): Promise<CarrierOffer[]> {
  assertRealCarrier(carrierId)
  const client = await requireClient()
  let query = client
    .from('offers')
    .select(`${OFFER_COLUMNS}, shipment_requests(pickup_city, destination_city)`)
    .eq('carrier_id', carrierId)
    .order('created_at', { ascending: false })
  if (status) {
    query = query.eq('status', status)
  }
  const embedded = await query
  if (!embedded.error) {
    return parseOffers(embedded.data)
  }

  let plain = client.from('offers').select(OFFER_COLUMNS).eq('carrier_id', carrierId).order('created_at', { ascending: false })
  if (status) {
    plain = plain.eq('status', status)
  }
  const result = await plain
  if (result.error) {
    throw new Error(result.error.message)
  }
  const rows = parseOffers(result.data)
  return withCities(rows, await cityByRequest(rows.map((row) => row.requestId)))
}

export async function getCarrierOffer(carrierId: string, offerId: string): Promise<CarrierOffer | null> {
  assertRealCarrier(carrierId)
  assertOfferId(offerId)
  const client = await requireClient()
  const embedded = await client
    .from('offers')
    .select(`${OFFER_COLUMNS}, shipment_requests(pickup_city, destination_city)`)
    .eq('id', offerId)
    .eq('carrier_id', carrierId)
    .maybeSingle()
  if (!embedded.error) {
    return parseOffer(embedded.data)
  }

  const plain = await client
    .from('offers')
    .select(OFFER_COLUMNS)
    .eq('id', offerId)
    .eq('carrier_id', carrierId)
    .maybeSingle()
  if (plain.error) {
    throw new Error(plain.error.message)
  }
  const row = parseOffer(plain.data)
  if (!row) {
    return null
  }
  const [withCity] = withCities([row], await cityByRequest([row.requestId]))
  return withCity ?? null
}

/** Pending offers only. Writes price_sar and proposed_pickup_at, never status. */
export async function updateCarrierOffer(
  carrierId: string,
  offerId: string,
  edits: OfferEdits,
): Promise<CarrierOffer> {
  const current = await getCarrierOffer(carrierId, offerId)
  if (!current) {
    throw new Error('not_found')
  }
  if (!canChangeOffer(current.status)) {
    throw new Error('edit_only_pending')
  }
  const client = await requireClient()
  const { data, error } = await client
    .from('offers')
    .update({
      price_sar: edits.priceSar,
      proposed_pickup_at: edits.proposedPickupAt,
    })
    .eq('id', offerId)
    .eq('carrier_id', carrierId)
    .eq('status', 'pending')
    .select('id')
  if (error) {
    throw new Error(error.message)
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('edit_only_pending')
  }
  const next = await getCarrierOffer(carrierId, offerId)
  if (!next) {
    throw new Error('not_found')
  }
  return next
}

/** Pending offers only. Status is changed by withdraw_offer, not by a client update. */
export async function withdrawCarrierOffer(carrierId: string, offerId: string): Promise<CarrierOffer> {
  const current = await getCarrierOffer(carrierId, offerId)
  if (!current) {
    throw new Error('not_found')
  }
  if (!canChangeOffer(current.status)) {
    throw new Error('edit_only_pending')
  }
  const client = await requireClient()
  const { error } = await client.rpc('withdraw_offer', { p_offer: offerId })
  if (error) {
    throw new Error(error.message)
  }
  const next = await getCarrierOffer(carrierId, offerId)
  if (!next) {
    throw new Error('not_found')
  }
  return next
}
