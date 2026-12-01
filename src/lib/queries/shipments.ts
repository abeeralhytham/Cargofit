/**
 * Shipments the signed-in carrier is carrying.
 * The home list is accepted offers whose request is confirmed, picked up,
 * or in transit.
 * Details read shipment_requests, packages, the customer when
 * can_view_profile allows it, and status_history.
 * set_transport_document while status is confirmed or picked_up.
 * advance_shipment_status(p_request, p_expected) uses the status on screen.
 * Do not call Supabase in preview mode.
 */

import { listRequestPackages } from '@/lib/queries/packages'
import type { RequestStatus } from '@/lib/queries/requests'
import type { StatusEvent } from '@/lib/queries/status'
import { supabase } from '@/lib/supabase'

export type ActiveShipmentRow = {
  shipment_id: string
  /** shipment_requests.ref_no. Null when the column could not be read. */
  ref_no: number | null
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

function readRefNo(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : Number.NaN
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null
  }
  return Math.trunc(parsed)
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
    ref_no: readRefNo(request.ref_no),
    pickup_city: readText(request.pickup_city),
    delivery_city: readText(request.destination_city),
    status: request.status,
    trip_id: readText(row.trip_id),
  }
}

export type CarrierShipmentPackage = {
  description: string
  length_cm: number
  width_cm: number
  height_cm: number
  quantity: number
  weight_kg: number
}

export type CarrierShipmentDetail = {
  shipment_id: string
  /** shipment_requests.ref_no. Null when the column could not be read. */
  ref_no: number | null
  customer_name: string
  customer_phone: string
  pickup_address: string
  pickup_city: string
  delivery_address: string
  delivery_city: string
  preferred_pickup_date: string
  packages: CarrierShipmentPackage[]
  total_weight: number
  total_volume: number
  status: RequestStatus
  status_history: StatusEvent[]
  transport_document_number: string | null
  created_at: string | null
  trip_id: string | null
}

function packageVolumeM3(item: CarrierShipmentPackage): number {
  return (item.length_cm * item.width_cm * item.height_cm * item.quantity) / 1_000_000
}

/** One shipment this carrier can see, including the customer when the database allows it. */
export async function getCarrierShipment(carrierId: string, shipmentId: string): Promise<CarrierShipmentDetail | null> {
  assertRealCarrier(carrierId)
  if (shipmentId.trim() === '') {
    return null
  }
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }

  const request = await supabase
    .from('shipment_requests')
    .select(
      'id, ref_no, customer_id, pickup_address, pickup_city, destination_address, destination_city, preferred_pickup_date, status, transport_document_no, created_at',
    )
    .eq('id', shipmentId)
    .maybeSingle()
  if (request.error) {
    throw new Error(request.error.message)
  }
  const row = request.data
  if (!row || !isRequestStatus(row.status)) {
    return null
  }

  const [history, packages, customer] = await Promise.all([
    supabase
      .from('status_history')
      .select('status, changed_at')
      .eq('request_id', shipmentId)
      .order('changed_at', { ascending: true }),
    listRequestPackages(shipmentId),
    customerContact(row.customer_id),
  ])
  if (history.error) {
    throw new Error(history.error.message)
  }

  const lines: CarrierShipmentPackage[] = packages.map((item) => ({
    description: item.description,
    length_cm: item.lengthCm,
    width_cm: item.widthCm,
    height_cm: item.heightCm,
    quantity: item.quantity,
    weight_kg: item.weightKg,
  }))
  const documentNo = row.transport_document_no?.trim() ?? ''

  return {
    shipment_id: row.id,
    ref_no: readRefNo(row.ref_no),
    customer_name: customer.name,
    customer_phone: customer.phone,
    pickup_address: row.pickup_address,
    pickup_city: row.pickup_city,
    delivery_address: row.destination_address,
    delivery_city: row.destination_city,
    preferred_pickup_date: row.preferred_pickup_date,
    packages: lines,
    total_weight: lines.reduce((sum, item) => sum + item.weight_kg * item.quantity, 0),
    total_volume: lines.reduce((sum, item) => sum + packageVolumeM3(item), 0),
    status: row.status,
    status_history: (history.data ?? []).map((event) => ({ status: event.status, at: event.changed_at })),
    transport_document_number: documentNo === '' ? null : documentNo,
    created_at: row.created_at,
    trip_id: null,
  }
}

function isRequestStatus(value: string): value is RequestStatus {
  return (
    value === 'open' ||
    value === 'offered' ||
    value === 'confirmed' ||
    value === 'picked_up' ||
    value === 'in_transit' ||
    value === 'delivered' ||
    value === 'cancelled'
  )
}

async function customerContact(customerId: string): Promise<{ name: string; phone: string }> {
  const empty = { name: '', phone: '' }
  if (!supabase || customerId.trim() === '') {
    return empty
  }
  const allowed = await supabase.rpc('can_view_profile', { p_profile: customerId })
  if (allowed.error) {
    throw new Error(allowed.error.message)
  }
  if (!allowed.data) {
    return empty
  }
  const profile = await supabase.from('profiles').select('full_name, phone').eq('id', customerId).maybeSingle()
  if (profile.error) {
    throw new Error(profile.error.message)
  }
  return {
    name: profile.data?.full_name ?? '',
    phone: profile.data?.phone ?? '',
  }
}

export async function listCarrierActiveShipments(carrierId: string): Promise<ActiveShipmentRow[]> {
  assertRealCarrier(carrierId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { data, error } = await supabase
    .from('offers')
    .select('request_id, trip_id, shipment_requests!request_id(id, ref_no, pickup_city, destination_city, status)')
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

/** Saves the document number. Allowed only while the shipment is confirmed or picked up. */
export async function setCarrierTransportDocument(shipmentId: string, documentNumber: string): Promise<void> {
  const number = documentNumber.trim()
  if (shipmentId.trim() === '' || number === '') {
    throw new Error('Transport document number is required')
  }
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { error } = await supabase.rpc('set_transport_document', {
    p_request: shipmentId,
    p_number: number,
  })
  if (error) {
    throw new Error(error.message)
  }
}

/** Moves one step forward only when the stored status is still the status on screen. */
export async function advanceCarrierShipmentStatus(
  shipmentId: string,
  expected: RequestStatus,
): Promise<RequestStatus> {
  if (shipmentId.trim() === '') {
    throw new Error('Shipment not found')
  }
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { data, error } = await supabase.rpc('advance_shipment_status', {
    p_request: shipmentId,
    p_expected: expected,
  })
  if (error) {
    throw new Error(error.message)
  }
  if (!isRequestStatus(data)) {
    throw new Error('Shipment not found')
  }
  return data
}
