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
  /** shipment_requests.ref_no. Null when the column could not be read. */
  refNo: number | null
  tripId: string
  tripOriginCity: string
  tripDestinationCity: string
  tripDepartureAt: string
  tripPlate: string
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
const OFFER_EMBED =
  `${OFFER_COLUMNS}, shipment_requests!request_id(pickup_city, destination_city, ref_no), trips!trip_id(origin_city, destination_city, departure_date, vehicles(plate_number))`

type TripSummary = {
  origin: string
  destination: string
  departure: string
  plate: string
}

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

function readRefNo(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : Number.NaN
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null
  }
  return Math.trunc(parsed)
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

function readTripSummary(value: unknown): TripSummary {
  const trip = relatedRecord(value)
  const vehicle = relatedRecord(trip?.vehicles)
  return {
    origin: readText(trip?.origin_city),
    destination: readText(trip?.destination_city),
    departure: readText(trip?.departure_date),
    plate: readText(vehicle?.plate_number).trim(),
  }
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
  const trip = readTripSummary(row.trips)
  return {
    id: row.id,
    requestId: readText(row.request_id),
    refNo: readRefNo(request?.ref_no),
    tripId: readText(row.trip_id),
    tripOriginCity: trip.origin,
    tripDestinationCity: trip.destination,
    tripDepartureAt: trip.departure,
    tripPlate: trip.plate,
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

async function cityByRequest(
  requestIds: string[],
): Promise<Map<string, { pickup: string; destination: string; refNo: number | null }>> {
  const cities = new Map<string, { pickup: string; destination: string; refNo: number | null }>()
  const client = await requireClient()
  const unique = [...new Set(requestIds.filter((id) => id.trim() !== ''))]
  if (unique.length === 0) {
    return cities
  }
  const { data, error } = await client
    .from('shipment_requests')
    .select('id, ref_no, pickup_city, destination_city')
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
      refNo: readRefNo(record.ref_no),
    })
  }
  return cities
}

async function tripById(tripIds: string[]): Promise<Map<string, TripSummary>> {
  const trips = new Map<string, TripSummary>()
  const client = await requireClient()
  const unique = [...new Set(tripIds.filter((id) => id.trim() !== ''))]
  if (unique.length === 0) {
    return trips
  }
  const embedded = await client
    .from('trips')
    .select('id, origin_city, destination_city, departure_date, vehicles(plate_number)')
    .in('id', unique)
  const data = embedded.error
    ? (await client.from('trips').select('id, origin_city, destination_city, departure_date').in('id', unique)).data
    : embedded.data
  if (!Array.isArray(data)) {
    return trips
  }
  for (const row of data) {
    if (!row || typeof row !== 'object') {
      continue
    }
    const record = row as Record<string, unknown>
    if (typeof record.id !== 'string') {
      continue
    }
    trips.set(record.id, readTripSummary(record))
  }
  return trips
}

function withTrips(rows: CarrierOffer[], trips: Map<string, TripSummary>): CarrierOffer[] {
  return rows.map((row) => {
    if (row.tripOriginCity !== '' || row.tripDestinationCity !== '' || row.tripDepartureAt !== '') {
      return row
    }
    const trip = trips.get(row.tripId)
    if (!trip) {
      return row
    }
    return {
      ...row,
      tripOriginCity: trip.origin,
      tripDestinationCity: trip.destination,
      tripDepartureAt: trip.departure,
      tripPlate: row.tripPlate || trip.plate,
    }
  })
}

function withCities(
  rows: CarrierOffer[],
  cities: Map<string, { pickup: string; destination: string; refNo: number | null }>,
): CarrierOffer[] {
  return rows.map((row) => {
    const city = cities.get(row.requestId)
    if (!city || (row.pickupCity !== '' && row.destinationCity !== '' && row.refNo !== null)) {
      return row
    }
    return {
      ...row,
      pickupCity: row.pickupCity || city.pickup,
      destinationCity: row.destinationCity || city.destination,
      refNo: row.refNo ?? city.refNo,
    }
  })
}

/** Offers submitted by this carrier. RLS is the second guard. */
export async function listCarrierOffers(carrierId: string, status?: OfferStatus): Promise<CarrierOffer[]> {
  assertRealCarrier(carrierId)
  const client = await requireClient()
  let query = client
    .from('offers')
    .select(OFFER_EMBED)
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
  const [cities, trips] = await Promise.all([
    cityByRequest(rows.map((row) => row.requestId)),
    tripById(rows.map((row) => row.tripId)),
  ])
  return withTrips(withCities(rows, cities), trips)
}

export async function getCarrierOffer(carrierId: string, offerId: string): Promise<CarrierOffer | null> {
  assertRealCarrier(carrierId)
  assertOfferId(offerId)
  const client = await requireClient()
  const embedded = await client
    .from('offers')
    .select(OFFER_EMBED)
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
  const [cities, trips] = await Promise.all([cityByRequest([row.requestId]), tripById([row.tripId])])
  const [withCity] = withTrips(withCities([row], cities), trips)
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

export type NewCarrierOffer = {
  requestId: string
  tripId: string
  priceSar: number
  proposedPickupAt: string
}

/** Inserts a pending offer. Status is set by the database, not the client. */
export async function insertCarrierOffer(carrierId: string, input: NewCarrierOffer): Promise<CarrierOffer> {
  assertRealCarrier(carrierId)
  if (input.requestId.trim() === '' || input.tripId.trim() === '') {
    throw new Error('not_found')
  }
  if (!(input.priceSar > 0) || input.proposedPickupAt.trim() === '') {
    throw new Error('invalid')
  }
  const client = await requireClient()
  const { data, error } = await client
    .from('offers')
    .insert({
      request_id: input.requestId,
      carrier_id: carrierId,
      trip_id: input.tripId,
      price_sar: input.priceSar,
      proposed_pickup_at: input.proposedPickupAt,
    })
    .select('id')
    .maybeSingle()
  if (error) {
    throw new Error(error.message)
  }
  const id = data && typeof data === 'object' && 'id' in data && typeof data.id === 'string' ? data.id : ''
  const created = id === '' ? null : await getCarrierOffer(carrierId, id)
  if (!created) {
    throw new Error('not_found')
  }
  return created
}

export type CustomerOffer = {
  id: string
  carrierName: string
  vehicleType: string
  priceSar: number
  proposedPickupAt: string
  status: 'pending' | 'accepted'
}

function parseCustomerOffer(value: unknown): CustomerOffer | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  const priceSar = readNumber(row.price_sar)
  const id = readText(row.offer_id) || readText(row.id)
  if (id === '' || priceSar === null || (row.status !== 'pending' && row.status !== 'accepted')) {
    return null
  }
  return {
    id,
    carrierName: readText(row.carrier_name),
    vehicleType: readText(row.vehicle_type),
    priceSar,
    proposedPickupAt: readText(row.proposed_pickup_at),
    status: row.status,
  }
}

/** Offers a customer can compare. Ordered by price in the database. */
export async function listCustomerOffers(requestId: string): Promise<CustomerOffer[]> {
  if (requestId.trim() === '') {
    return []
  }
  const client = await requireClient()
  const { data, error } = await client.rpc('get_offers', { p_request: requestId })
  if (error) {
    throw new Error(error.message)
  }
  if (!Array.isArray(data)) {
    return []
  }
  return data.flatMap((row) => {
    const parsed = parseCustomerOffer(row)
    return parsed ? [parsed] : []
  })
}

/** Accepts one offer. The caller shows a success notice only after this resolves. */
export async function acceptCustomerOffer(offerId: string): Promise<void> {
  if (offerId.trim() === '') {
    throw new Error('not_found')
  }
  const client = await requireClient()
  const { error } = await client.rpc('accept_offer', { p_offer: offerId })
  if (error) {
    throw new Error(error.message)
  }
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
