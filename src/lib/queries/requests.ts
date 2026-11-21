/**
 * shipment_requests — reads and the customer actions that have an RPC.
 *
 * Select the signed-in customer's rows (RLS: can_see_request).
 * There is no create RPC. Insert only these columns:
 *   customer_id, pickup_address, pickup_city, pickup_lat, pickup_lng,
 *   destination_address, destination_city, destination_lat, destination_lng,
 *   preferred_pickup_date.
 * Update, only while status = 'open', and only:
 *   pickup_address, pickup_city, pickup_lat, pickup_lng,
 *   destination_address, destination_city, destination_lat, destination_lng,
 *   preferred_pickup_date.
 * Do not write status, accepted_offer_id, cancel_reason, or cancelled_by.
 *
 * supabase.rpc('reopen_request', { p_request })
 *   Only when status is 'offered'. Rejects pending offers and returns the
 *   request to 'open' so it can be edited.
 * supabase.rpc('cancel_request', { p_request, p_reason })
 *   Customer may cancel when status is 'open', 'offered', or 'confirmed'.
 *   After pickup the database rejects the call.
 *
 * Do not call Supabase in preview mode.
 * Preview rows live in src/lib/preview-requests.ts.
 */

import { requestStatus } from '@/lib/constants'
import { listRequestPackages, type ShipmentPackage } from '@/lib/queries/packages'
import { supabase } from '@/lib/supabase'

export type RequestStatus = keyof typeof requestStatus

export type CustomerRequestSummary = {
  id: string
  /** shipment_requests.ref_no. Null when the column could not be read. */
  refNo: number | null
  pickupCity: string
  destinationCity: string
  preferredPickupDate: string
  status: RequestStatus
  offersCount: number
}

export type CustomerRequestDetail = CustomerRequestSummary & {
  pickupAddress: string
  destinationAddress: string
  packages: ShipmentPackage[]
  cancellation: 'free' | 'late' | null
  /** shipment_requests.created_at. Empty when the column could not be read. */
  createdAt: string
}

export type RequestEdits = {
  pickupAddress: string
  pickupCity: string
  destinationAddress: string
  destinationCity: string
  preferredPickupDate: string
}

export type CancellationWindow = 'free' | 'late' | 'closed'

const LATE_CANCEL_REASON = 'Late cancellation: within 24 hours of the preferred pickup.'
const FREE_CANCEL_REASON = 'Cancelled more than 24 hours before the preferred pickup.'

export function canEditRequest(status: RequestStatus): boolean {
  return status === 'open'
}

export function canReopenRequest(status: RequestStatus): boolean {
  return status === 'offered'
}

export function canCancelRequest(status: RequestStatus): boolean {
  return status === 'open' || status === 'offered' || status === 'confirmed'
}

/** Free until 24 hours before 00:00 Asia/Riyadh on the preferred pickup date. */
export function cancellationWindow(
  status: RequestStatus,
  preferredPickupDate: string,
  now = new Date(),
): CancellationWindow {
  if (!canCancelRequest(status)) {
    return 'closed'
  }
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(preferredPickupDate)
  if (!match) {
    return 'late'
  }
  const appointment = new Date(`${match[1]}T00:00:00+03:00`)
  if (Number.isNaN(appointment.getTime())) {
    return 'late'
  }
  const cutoff = appointment.getTime() - 24 * 60 * 60 * 1000
  return now.getTime() <= cutoff ? 'free' : 'late'
}

const riyadhDate: Intl.DateTimeFormatOptions = {
  timeZone: 'Asia/Riyadh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}

/** Today in Asia/Riyadh, as YYYY-MM-DD. */
export function riyadhToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', riyadhDate).format(now)
}

export function validateRequestEdits(edits: RequestEdits): string | null {
  const pickupAddress = edits.pickupAddress.trim()
  const pickupCity = edits.pickupCity.trim()
  const destinationAddress = edits.destinationAddress.trim()
  const destinationCity = edits.destinationCity.trim()
  const preferredPickupDate = edits.preferredPickupDate.trim()
  if (pickupAddress === '' || pickupCity === '' || destinationAddress === '' || destinationCity === '') {
    return 'missing'
  }
  if (pickupAddress.toLowerCase() === destinationAddress.toLowerCase()) {
    return 'same_address'
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredPickupDate)) {
    return 'invalid_date'
  }
  if (preferredPickupDate < riyadhToday()) {
    return 'invalid_date'
  }
  return null
}

const REQUEST_COLUMNS = 'id, ref_no, pickup_city, destination_city, preferred_pickup_date, status'

function assertRealCustomer(customerId: string) {
  if (customerId === 'preview') {
    throw new Error('Preview data must not be loaded from Supabase')
  }
  if (customerId.trim() === '') {
    throw new Error('A signed-in customer is required')
  }
}

function isRequestStatus(value: unknown): value is RequestStatus {
  return typeof value === 'string' && value in requestStatus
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

function readOffersCount(value: unknown): number {
  const row = Array.isArray(value) ? value[0] : value
  if (!row || typeof row !== 'object' || !('count' in row)) {
    return 0
  }
  const count = (row as { count: unknown }).count
  const parsed = typeof count === 'number' ? count : Number(count)
  return Number.isFinite(parsed) ? parsed : 0
}

function parseRequestRow(value: unknown): CustomerRequestSummary | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  if (typeof row.id !== 'string' || !isRequestStatus(row.status)) {
    return null
  }
  return {
    id: row.id,
    refNo: readRefNo(row.ref_no),
    pickupCity: readText(row.pickup_city),
    destinationCity: readText(row.destination_city),
    preferredPickupDate: readText(row.preferred_pickup_date),
    status: row.status,
    offersCount: readOffersCount(row.offers),
  }
}

function parseRows(data: unknown): CustomerRequestSummary[] {
  if (!Array.isArray(data)) {
    return []
  }
  return data.flatMap((row) => {
    const parsed = parseRequestRow(row)
    return parsed ? [parsed] : []
  })
}

async function countOffers(requestIds: string[]): Promise<Map<string, number> | null> {
  if (!supabase || requestIds.length === 0) {
    return new Map()
  }
  const { data, error } = await supabase.from('offers').select('request_id').in('request_id', requestIds)
  if (error) {
    return null
  }
  const counts = new Map<string, number>()
  if (!Array.isArray(data)) {
    return counts
  }
  for (const row of data) {
    if (!row || typeof row !== 'object' || !('request_id' in row)) {
      continue
    }
    const requestId = (row as { request_id: unknown }).request_id
    if (typeof requestId !== 'string') {
      continue
    }
    counts.set(requestId, (counts.get(requestId) ?? 0) + 1)
  }
  return counts
}

/**
 * Rows for the signed-in customer only. The query filters on customer_id;
 * RLS (can_see_request) is the second guard.
 * Offer totals use the offers embed, then a direct offers read if that embed
 * is not available. A failed offers read leaves the count at 0 and still
 * returns the requests.
 */
export async function listCustomerRequests(customerId: string): Promise<CustomerRequestSummary[]> {
  assertRealCustomer(customerId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }

  const embedded = await supabase
    .from('shipment_requests')
    .select(`${REQUEST_COLUMNS}, offers(count)`)
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })

  if (!embedded.error) {
    return parseRows(embedded.data)
  }

  const plain = await supabase
    .from('shipment_requests')
    .select(REQUEST_COLUMNS)
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })

  if (plain.error) {
    throw new Error(plain.error.message)
  }

  const rows = parseRows(plain.data)
  const counts = await countOffers(rows.map((row) => row.id))
  if (!counts) {
    return rows
  }
  return rows.map((row) => ({
    ...row,
    offersCount: counts.get(row.id) ?? 0,
  }))
}

const DETAIL_COLUMNS =
  'id, ref_no, pickup_address, pickup_city, destination_address, destination_city, preferred_pickup_date, status, cancel_reason, created_at'

function readCancellation(status: RequestStatus, reason: string): 'free' | 'late' | null {
  if (status !== 'cancelled') {
    return null
  }
  if (reason.startsWith('Late cancellation')) {
    return 'late'
  }
  return reason.trim() === '' ? null : 'free'
}

function parseDetail(value: unknown, packages: ShipmentPackage[]): CustomerRequestDetail | null {
  const summary = parseRequestRow(value)
  if (!summary || !value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  return {
    ...summary,
    pickupAddress: readText(row.pickup_address),
    destinationAddress: readText(row.destination_address),
    packages,
    cancellation: readCancellation(summary.status, readText(row.cancel_reason)),
    createdAt: readText(row.created_at),
  }
}

async function selectRequest(customerId: string, requestId: string) {
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const embedded = await supabase
    .from('shipment_requests')
    .select(`${DETAIL_COLUMNS}, offers(count)`)
    .eq('id', requestId)
    .eq('customer_id', customerId)
    .maybeSingle()
  if (!embedded.error) {
    return embedded.data
  }
  const plain = await supabase
    .from('shipment_requests')
    .select(DETAIL_COLUMNS)
    .eq('id', requestId)
    .eq('customer_id', customerId)
    .maybeSingle()
  if (plain.error) {
    throw new Error(plain.error.message)
  }
  return plain.data
}

export async function getCustomerRequest(customerId: string, requestId: string): Promise<CustomerRequestDetail | null> {
  assertRealCustomer(customerId)
  if (requestId.trim() === '') {
    return null
  }
  const row = await selectRequest(customerId, requestId)
  if (!row) {
    return null
  }
  const packages = await listRequestPackages(requestId)
  return parseDetail(row, packages)
}

function readInsertedRow(data: unknown): { id: string; refNo: number | null } | null {
  const row = Array.isArray(data) ? data[0] : data
  if (!row || typeof row !== 'object' || !('id' in row)) {
    return null
  }
  const id = (row as { id: unknown }).id
  if (typeof id !== 'string' || id.trim() === '') {
    return null
  }
  const refNo = 'ref_no' in row ? readRefNo((row as { ref_no: unknown }).ref_no) : null
  return { id, refNo }
}

/**
 * Inserts one open shipment request. There is no create RPC.
 * Status and cancellation columns are left to the database defaults.
 * Coordinates stay null until maps exist.
 */
export async function createCustomerRequest(
  customerId: string,
  edits: RequestEdits,
): Promise<{ id: string; refNo: number | null }> {
  assertRealCustomer(customerId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const invalid = validateRequestEdits(edits)
  if (invalid) {
    throw new Error(invalid)
  }
  const { data, error } = await supabase
    .from('shipment_requests')
    .insert({
      customer_id: customerId,
      pickup_address: edits.pickupAddress.trim(),
      pickup_city: edits.pickupCity.trim(),
      pickup_lat: null,
      pickup_lng: null,
      destination_address: edits.destinationAddress.trim(),
      destination_city: edits.destinationCity.trim(),
      destination_lat: null,
      destination_lng: null,
      preferred_pickup_date: edits.preferredPickupDate.trim(),
    })
    .select('id, ref_no')
  if (error) {
    throw new Error(error.message)
  }
  const created = readInsertedRow(data)
  if (!created) {
    throw new Error('create_unconfirmed')
  }
  return created
}

export async function updateCustomerRequest(
  customerId: string,
  requestId: string,
  edits: RequestEdits,
): Promise<CustomerRequestDetail> {
  assertRealCustomer(customerId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const invalid = validateRequestEdits(edits)
  if (invalid) {
    throw new Error(invalid)
  }
  const { data, error } = await supabase
    .from('shipment_requests')
    .update({
      pickup_address: edits.pickupAddress.trim(),
      pickup_city: edits.pickupCity.trim(),
      destination_address: edits.destinationAddress.trim(),
      destination_city: edits.destinationCity.trim(),
      preferred_pickup_date: edits.preferredPickupDate.trim(),
    })
    .eq('id', requestId)
    .eq('customer_id', customerId)
    .eq('status', 'open')
    .select('id')
  if (error) {
    throw new Error(error.message)
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('edit_only_open')
  }
  const next = await getCustomerRequest(customerId, requestId)
  if (!next) {
    throw new Error('not_found')
  }
  return next
}

export async function reopenCustomerRequest(customerId: string, requestId: string): Promise<CustomerRequestDetail> {
  assertRealCustomer(customerId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { error } = await supabase.rpc('reopen_request', { p_request: requestId })
  if (error) {
    throw new Error(error.message)
  }
  const next = await getCustomerRequest(customerId, requestId)
  if (!next) {
    throw new Error('not_found')
  }
  return next
}

export async function cancelCustomerRequest(customerId: string, requestId: string): Promise<CustomerRequestDetail> {
  assertRealCustomer(customerId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const current = await getCustomerRequest(customerId, requestId)
  if (!current) {
    throw new Error('not_found')
  }
  const window = cancellationWindow(current.status, current.preferredPickupDate)
  if (window === 'closed') {
    throw new Error('cancel_closed')
  }
  const { error } = await supabase.rpc('cancel_request', {
    p_request: requestId,
    p_reason: window === 'late' ? LATE_CANCEL_REASON : FREE_CANCEL_REASON,
  })
  if (error) {
    throw new Error(error.message)
  }
  const next = await getCustomerRequest(customerId, requestId)
  if (!next) {
    throw new Error('not_found')
  }
  return { ...next, cancellation: next.cancellation ?? window }
}
