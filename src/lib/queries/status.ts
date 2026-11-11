/**
 * status_history — read-only timeline (UC-07, UC-13).
 *
 * Select rows for a request the user can see. Order by changed_at.
 * Authenticated users cannot insert, update, or delete history.
 * Triggers and the RPCs write the rows.
 *
 * supabase.rpc('advance_shipment_status', { p_request })
 *   Only the carrier on the accepted offer.
 *   confirmed → picked_up → in_transit → delivered.
 *   Returns the new request_status.
 *
 * Do not call Supabase in preview mode.
 */

import { requestStatus } from '@/lib/constants'
import type { RequestStatus } from '@/lib/queries/requests'
import { supabase } from '@/lib/supabase'

export type StatusEvent = {
  status: RequestStatus
  at: string
}

export type ShipmentCarrier = {
  name: string
  phone: string
  vehicleType: string
}

const STATUS_KEYS = ['status', 'new_status', 'request_status', 'to_status'] as const
const DOCUMENT_KEYS = ['transport_document_number', 'transport_document', 'waybill_number'] as const

function isRequestStatus(value: unknown): value is RequestStatus {
  return typeof value === 'string' && value in requestStatus
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function readStatus(row: Record<string, unknown>): RequestStatus | null {
  for (const key of STATUS_KEYS) {
    if (isRequestStatus(row[key])) {
      return row[key]
    }
  }
  return null
}

function parseEvent(value: unknown): StatusEvent | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  const status = readStatus(row)
  const at = readText(row.changed_at)
  if (!status || at === '') {
    return null
  }
  return { status, at }
}

/** Empty when the history table cannot be read. Does not throw. */
export async function listStatusHistory(requestId: string): Promise<StatusEvent[]> {
  if (!supabase || requestId.trim() === '') {
    return []
  }
  const { data, error } = await supabase
    .from('status_history')
    .select('*')
    .eq('request_id', requestId)
    .order('changed_at', { ascending: true })
  if (error || !Array.isArray(data)) {
    return []
  }
  return data.flatMap((row) => {
    const event = parseEvent(row)
    return event ? [event] : []
  })
}

export async function readTransportDocument(requestId: string): Promise<string | null> {
  if (!supabase || requestId.trim() === '') {
    return null
  }
  const { data, error } = await supabase.from('shipment_requests').select('*').eq('id', requestId).maybeSingle()
  if (error || !data || typeof data !== 'object') {
    return null
  }
  const row = data as Record<string, unknown>
  for (const key of DOCUMENT_KEYS) {
    const value = readText(row[key])
    if (value !== '') {
      return value
    }
  }
  return null
}

export async function readAcceptedCarrier(requestId: string): Promise<ShipmentCarrier | null> {
  if (!supabase || requestId.trim() === '') {
    return null
  }
  const { data, error } = await supabase.rpc('get_offers', { p_request: requestId })
  if (error || !Array.isArray(data)) {
    return null
  }
  for (const value of data) {
    if (!value || typeof value !== 'object') {
      continue
    }
    const row = value as Record<string, unknown>
    if (readText(row.status) !== 'accepted') {
      continue
    }
    const name = readText(row.carrier_name)
    if (name === '') {
      continue
    }
    return {
      name,
      phone: readText(row.carrier_phone),
      vehicleType: readText(row.vehicle_type),
    }
  }
  return null
}
