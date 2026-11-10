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
import { supabase } from '@/lib/supabase'

export type RequestStatus = keyof typeof requestStatus

export type CustomerRequestSummary = {
  id: string
  pickupCity: string
  destinationCity: string
  preferredPickupDate: string
  status: RequestStatus
  offersCount: number
}

const REQUEST_COLUMNS = 'id, pickup_city, destination_city, preferred_pickup_date, status'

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
