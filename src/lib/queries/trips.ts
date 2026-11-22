/**
 * trips — carrier's own trips, plus compatible requests for one trip.
 *
 * There is no create or complete RPC. The carrier manages their own rows
 * (RLS). Insert carrier_id, vehicle_id, origin_city, destination_city,
 * departure_date, arrival_date, available_weight_kg, available_volume_m3.
 * Dates are calendar days (YYYY-MM-DD), never a time.
 * origin_radius_km and destination_radius_km stay at the database default, 100.
 * status defaults to 'active'. validate_trip checks the vehicle owner,
 * payload, cargo volume, and (on insert) that departure is not in the past.
 * origin_city must differ from destination_city. arrival_date >= departure_date.
 * trip_status is active | completed | cancelled. Unlike request status, the
 * schema does not lock trips.status behind an RPC.
 *
 * supabase.rpc('compatible_requests', { p_trip })
 *   The trip must belong to the caller and be active.
 *   Returns request_id, pickup_city, destination_city, preferred_pickup_date,
 *   package_count, total_weight_kg, total_volume_m3, pickup_deadhead_km,
 *   destination_deadhead_km, days_from_departure, offer_sent.
 *   Route, date, and capacity are decided in the database.
 *   Do not reimplement request_fits_trip on the client.
 *
 * Do not call Supabase in preview mode.
 * Preview rows live in src/lib/preview-compatible.ts.
 */

import { listRequestPackages, type ShipmentPackage } from '@/lib/queries/packages'
import { supabase } from '@/lib/supabase'

export type TripStoreStatus = 'active' | 'completed' | 'cancelled'

export type CarrierTrip = {
  id: string
  originCity: string
  destinationCity: string
  departureAt: string
  arrivalAt: string
  availableWeightKg: number
  availableVolumeM3: number
  vehicleLabel: string
  status: TripStoreStatus
  displayStatus: 'upcoming' | 'active' | 'completed' | 'cancelled'
}

export type NewCarrierTrip = {
  vehicleId: string
  originCity: string
  destinationCity: string
  departureAt: string
  arrivalAt: string
  availableWeightKg: number
  availableVolumeM3: number
}

export type CompatibleRequest = {
  requestId: string
  /** shipment_requests.ref_no. Null when the column could not be read. */
  refNo: number | null
  pickupCity: string
  destinationCity: string
  preferredPickupDate: string
  packageCount: number
  totalWeightKg: number
  totalVolumeM3: number
  pickupDeadheadKm: number
  destinationDeadheadKm: number
  daysFromDeparture: number
  offerSent: boolean
}

export type CompatibleRequestDetail = CompatibleRequest & {
  pickupAddress: string
  destinationAddress: string
  /** null when package lines could not be read. Totals above still come from matching. */
  packages: ShipmentPackage[] | null
  trip: CarrierTrip | null
}

export function activeTripTiming(departureAt: string, now = new Date()): 'upcoming' | 'active' {
  const departure = new Date(departureAt)
  if (!Number.isNaN(departure.getTime()) && departure.getTime() > now.getTime()) {
    return 'upcoming'
  }
  return 'active'
}

export function extraDistanceKm(request: Pick<CompatibleRequest, 'pickupDeadheadKm' | 'destinationDeadheadKm'>): number {
  return request.pickupDeadheadKm + request.destinationDeadheadKm
}

function assertRealCarrier(carrierId: string) {
  if (carrierId === 'preview') {
    throw new Error('Preview data must not be loaded from Supabase')
  }
  if (carrierId.trim() === '') {
    throw new Error('A signed-in carrier is required')
  }
}

function assertTripId(tripId: string) {
  if (tripId.trim() === '') {
    throw new Error('Choose a trip')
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

function readRefNo(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : Number.NaN
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null
  }
  return Math.trunc(parsed)
}

function readBool(value: unknown): boolean | null {
  if (typeof value === 'boolean') {
    return value
  }
  if (typeof value === 'number') {
    return value !== 0
  }
  if (value === 'true' || value === 't' || value === '1') {
    return true
  }
  if (value === 'false' || value === 'f' || value === '0') {
    return false
  }
  return null
}

function vehicleLabel(value: unknown): string {
  const row = Array.isArray(value) ? value[0] : value
  if (!row || typeof row !== 'object') {
    return ''
  }
  const record = row as Record<string, unknown>
  const type = readText(record.vehicle_type).trim()
  const plate = readText(record.plate_number).trim()
  if (type !== '' && plate !== '') {
    return `${type} · ${plate}`
  }
  return type || plate
}

function parseTrip(value: unknown): CarrierTrip | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  const weight = readNumber(row.available_weight_kg)
  const volume = readNumber(row.available_volume_m3)
  const departureAt = readText(row.departure_date)
  if (typeof row.id !== 'string' || departureAt.trim() === '' || weight === null || volume === null) {
    return null
  }
  const status: TripStoreStatus =
    row.status === 'completed' || row.status === 'cancelled' ? row.status : 'active'
  return {
    id: row.id,
    originCity: readText(row.origin_city),
    destinationCity: readText(row.destination_city),
    departureAt,
    arrivalAt: readText(row.arrival_date),
    availableWeightKg: weight,
    availableVolumeM3: volume,
    vehicleLabel: vehicleLabel(row.vehicles),
    status,
    displayStatus: status === 'active' ? activeTripTiming(departureAt) : status,
  }
}

function parseTrips(data: unknown): CarrierTrip[] {
  if (!Array.isArray(data)) {
    return []
  }
  const rows = data.flatMap((row) => {
    const parsed = parseTrip(row)
    return parsed ? [parsed] : []
  })
  if (data.length > 0 && rows.length === 0) {
    throw new Error('Could not read trips')
  }
  return rows
}

function parseCompatible(value: unknown): CompatibleRequest | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  const packageCount = readNumber(row.package_count)
  const totalWeightKg = readNumber(row.total_weight_kg)
  const totalVolumeM3 = readNumber(row.total_volume_m3)
  const pickupDeadheadKm = readNumber(row.pickup_deadhead_km)
  const destinationDeadheadKm = readNumber(row.destination_deadhead_km)
  const daysFromDeparture = readNumber(row.days_from_departure)
  const offerSent = readBool(row.offer_sent)
  if (
    typeof row.request_id !== 'string' ||
    packageCount === null ||
    totalWeightKg === null ||
    totalVolumeM3 === null ||
    pickupDeadheadKm === null ||
    destinationDeadheadKm === null ||
    daysFromDeparture === null ||
    offerSent === null
  ) {
    return null
  }
  return {
    requestId: row.request_id,
    refNo: null,
    pickupCity: readText(row.pickup_city),
    destinationCity: readText(row.destination_city),
    preferredPickupDate: readText(row.preferred_pickup_date),
    packageCount,
    totalWeightKg,
    totalVolumeM3,
    pickupDeadheadKm,
    destinationDeadheadKm,
    daysFromDeparture,
    offerSent,
  }
}

function parseCompatibleRows(data: unknown): CompatibleRequest[] {
  if (!Array.isArray(data)) {
    return []
  }
  const rows = data.flatMap((row) => {
    const parsed = parseCompatible(row)
    return parsed ? [parsed] : []
  })
  if (data.length > 0 && rows.length === 0) {
    throw new Error('Could not read compatible requests')
  }
  return rows
}

const TRIP_COLUMNS =
  'id, origin_city, destination_city, departure_date, arrival_date, available_weight_kg, available_volume_m3, status'

/** Active trips for this carrier, soonest departure first. */
export async function listActiveTrips(carrierId: string): Promise<CarrierTrip[]> {
  assertRealCarrier(carrierId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }

  const embedded = await supabase
    .from('trips')
    .select(`${TRIP_COLUMNS}, vehicles(vehicle_type, plate_number)`)
    .eq('carrier_id', carrierId)
    .eq('status', 'active')
    .order('departure_date', { ascending: true })

  if (!embedded.error) {
    return parseTrips(embedded.data)
  }

  const plain = await supabase
    .from('trips')
    .select(TRIP_COLUMNS)
    .eq('carrier_id', carrierId)
    .eq('status', 'active')
    .order('departure_date', { ascending: true })

  if (plain.error) {
    throw new Error(plain.error.message)
  }
  return parseTrips(plain.data)
}

/** Every trip for this carrier, newest departure first. */
export async function listCarrierTrips(carrierId: string): Promise<CarrierTrip[]> {
  assertRealCarrier(carrierId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }

  const embedded = await supabase
    .from('trips')
    .select(`${TRIP_COLUMNS}, vehicles(vehicle_type, plate_number)`)
    .eq('carrier_id', carrierId)
    .order('departure_date', { ascending: false })

  if (!embedded.error) {
    return parseTrips(embedded.data)
  }

  const plain = await supabase
    .from('trips')
    .select(TRIP_COLUMNS)
    .eq('carrier_id', carrierId)
    .order('departure_date', { ascending: false })

  if (plain.error) {
    throw new Error(plain.error.message)
  }
  return parseTrips(plain.data)
}

export async function getCarrierTrip(carrierId: string, tripId: string): Promise<CarrierTrip | null> {
  assertRealCarrier(carrierId)
  assertTripId(tripId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }

  const embedded = await supabase
    .from('trips')
    .select(`${TRIP_COLUMNS}, vehicles(vehicle_type, plate_number)`)
    .eq('id', tripId)
    .eq('carrier_id', carrierId)
    .maybeSingle()

  if (!embedded.error) {
    return parseTrip(embedded.data)
  }

  const plain = await supabase
    .from('trips')
    .select(TRIP_COLUMNS)
    .eq('id', tripId)
    .eq('carrier_id', carrierId)
    .maybeSingle()

  if (plain.error) {
    throw new Error(plain.error.message)
  }
  return parseTrip(plain.data)
}

/** First YYYY-MM-DD in a date or date-time string. The trips columns are dates. */
function calendarDay(value: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim())
  if (!match) {
    throw new Error('invalid_date')
  }
  return match[1]
}

/** Inserts the carrier's own trip. Status and both radii stay at the database defaults. */
export async function insertCarrierTrip(carrierId: string, input: NewCarrierTrip): Promise<CarrierTrip> {
  assertRealCarrier(carrierId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { data, error } = await supabase
    .from('trips')
    .insert({
      carrier_id: carrierId,
      vehicle_id: input.vehicleId,
      origin_city: input.originCity,
      destination_city: input.destinationCity,
      departure_date: calendarDay(input.departureAt),
      arrival_date: calendarDay(input.arrivalAt),
      available_weight_kg: input.availableWeightKg,
      available_volume_m3: input.availableVolumeM3,
    })
    .select('id')
    .maybeSingle()
  if (error) {
    throw new Error(error.message)
  }
  const id = data && typeof data === 'object' && 'id' in data && typeof data.id === 'string' ? data.id : ''
  const created = id === '' ? null : await getCarrierTrip(carrierId, id)
  if (!created) {
    throw new Error('not_found')
  }
  return created
}

/** Active trips only. Status is written by the carrier; there is no complete RPC. */
export async function updateCarrierTripStatus(
  carrierId: string,
  tripId: string,
  status: 'completed' | 'cancelled',
): Promise<CarrierTrip> {
  const current = await getCarrierTrip(carrierId, tripId)
  if (!current) {
    throw new Error('not_found')
  }
  if (current.status !== 'active') {
    throw new Error('closed')
  }
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { data, error } = await supabase
    .from('trips')
    .update({ status })
    .eq('id', tripId)
    .eq('carrier_id', carrierId)
    .eq('status', 'active')
    .select('id')
  if (error) {
    throw new Error(error.message)
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('closed')
  }
  const next = await getCarrierTrip(carrierId, tripId)
  if (!next) {
    throw new Error('not_found')
  }
  return next
}

/** Requests the database already matched to this active trip. */
export async function listCompatibleRequests(tripId: string): Promise<CompatibleRequest[]> {
  assertTripId(tripId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { data, error } = await supabase.rpc('compatible_requests', { p_trip: tripId })
  if (error) {
    throw new Error(error.message)
  }
  const rows = parseCompatibleRows(data)
  const refs = await shipmentRefNos(rows.map((row) => row.requestId))
  return rows.map((row) => ({ ...row, refNo: refs.get(row.requestId) ?? null }))
}

/** shipment_requests.ref_no for the request ids the carrier can read. */
async function shipmentRefNos(requestIds: string[]): Promise<Map<string, number | null>> {
  const refs = new Map<string, number | null>()
  if (!supabase) {
    return refs
  }
  const unique = [...new Set(requestIds.filter((id) => id.trim() !== ''))]
  if (unique.length === 0) {
    return refs
  }
  const { data, error } = await supabase.from('shipment_requests').select('id, ref_no').in('id', unique)
  if (error || !Array.isArray(data)) {
    return refs
  }
  for (const row of data) {
    if (!row || typeof row !== 'object' || !('id' in row)) {
      continue
    }
    const id = (row as { id: unknown }).id
    if (typeof id !== 'string') {
      continue
    }
    refs.set(id, readRefNo((row as { ref_no: unknown }).ref_no))
  }
  return refs
}

async function readAddresses(requestId: string): Promise<{ pickup: string; destination: string }> {
  if (!supabase) {
    return { pickup: '', destination: '' }
  }
  const { data, error } = await supabase
    .from('shipment_requests')
    .select('pickup_address, destination_address')
    .eq('id', requestId)
    .maybeSingle()
  if (error || !data || typeof data !== 'object') {
    return { pickup: '', destination: '' }
  }
  const row = data as Record<string, unknown>
  return {
    pickup: readText(row.pickup_address),
    destination: readText(row.destination_address),
  }
}

/**
 * One compatible request, plus package lines when the carrier can read them.
 * Returns null when the request is no longer a match for the trip.
 */
export async function getCompatibleRequestDetail(
  carrierId: string,
  tripId: string,
  requestId: string,
): Promise<CompatibleRequestDetail | null> {
  assertRealCarrier(carrierId)
  if (requestId.trim() === '') {
    return null
  }
  const [matches, trips] = await Promise.all([
    listCompatibleRequests(tripId),
    listActiveTrips(carrierId).catch(() => [] as CarrierTrip[]),
  ])
  const match = matches.find((row) => row.requestId === requestId)
  if (!match) {
    return null
  }
  const [addresses, packages] = await Promise.all([
    readAddresses(requestId),
    listRequestPackages(requestId).catch(() => null),
  ])
  return {
    ...match,
    pickupAddress: addresses.pickup,
    destinationAddress: addresses.destination,
    packages,
    trip: trips.find((trip) => trip.id === tripId) ?? null,
  }
}
