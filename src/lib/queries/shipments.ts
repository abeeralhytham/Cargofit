/**
 * Active shipments for the signed-in carrier.
 * An active shipment is an accepted offer whose request is confirmed,
 * picked up, or in transit. Do not call Supabase in preview mode.
 */

import { supabase } from '@/lib/supabase'
import type { RequestStatus } from '@/lib/queries/requests'

export type ActiveShipmentRow = {
  shipment_id: string
  pickup_city: string
  delivery_city: string
  status: RequestStatus
  trip_id: string
}

const ACTIVE: ReadonlySet<RequestStatus> = new Set(['confirmed', 'picked_up', 'in_transit'])

function assertRealCarrier(carrierId: string) {
  if (carrierId === 'preview') {
    throw new Error('Preview data must not be loaded from Supabase')
  }
  if (carrierId.trim() === '') {
    throw new Error('A signed-in carrier is required')
  }
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function isActiveStatus(value: unknown): value is RequestStatus {
  return value === 'confirmed' || value === 'picked_up' || value === 'in_transit'
}

function parseShipment(value: unknown): ActiveShipmentRow | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  const requestValue = Array.isArray(row.shipment_requests) ? row.shipment_requests[0] : row.shipment_requests
  const request = requestValue && typeof requestValue === 'object' ? (requestValue as Record<string, unknown>) : null
  const shipmentId = readText(request?.id) || readText(row.request_id)
  if (shipmentId === '' || !request || !isActiveStatus(request.status) || !ACTIVE.has(request.status)) {
    return null
  }
  return {
    shipment_id: shipmentId,
    pickup_city: readText(request.pickup_city),
    delivery_city: readText(request.destination_city),
    status: request.status,
    trip_id: readText(row.trip_id),
  }
}

export async function listCarrierActiveShipments(carrierId: string): Promise<ActiveShipmentRow[]> {
  assertRealCarrier(carrierId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { data, error } = await supabase
    .from('offers')
    .select('request_id, trip_id, shipment_requests(id, pickup_city, destination_city, status)')
    .eq('carrier_id', carrierId)
    .eq('status', 'accepted')
  if (error) {
    throw new Error(error.message)
  }
  if (!Array.isArray(data)) {
    return []
  }
  const seen = new Set<string>()
  const rows: ActiveShipmentRow[] = []
  for (const item of data) {
    const parsed = parseShipment(item)
    if (!parsed || seen.has(parsed.shipment_id)) {
      continue
    }
    seen.add(parsed.shipment_id)
    rows.push(parsed)
  }
  return rows
}
