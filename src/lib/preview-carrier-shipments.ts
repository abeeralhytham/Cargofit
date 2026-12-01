/**
 * Carrier-facing shipment details for the frontend / preview phase.
 * Field names mirror the likely backend shape so Abeer / Dana can wire Supabase later.
 * Do not call Supabase from this module.
 */

import {
  advancePreviewShipmentStatus,
  getPreviewRequestDetail,
  getPreviewShipmentTracking,
  nextCarrierAdvanceStatus,
} from '@/lib/preview-requests'
import type { ShipmentPackage } from '@/lib/queries/packages'
import type { RequestStatus } from '@/lib/queries/requests'
import type { StatusEvent } from '@/lib/queries/status'

export type CarrierShipmentPackage = {
  description: string
  length_cm: number
  width_cm: number
  height_cm: number
  quantity: number
  weight_kg: number
}

/** Carrier shipment row shaped for a future backend mapping. */
export type CarrierShipment = {
  shipment_id: string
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

type CustomerContact = {
  customer_name: string
  customer_phone: string
}

/** Contact + trip links for carrier demo shipments. Kept out of the UI. */
const CARRIER_SHIPMENT_META: Record<string, CustomerContact & { trip_id: string }> = {
  'CF-104744': {
    customer_name: 'Layla Hassan',
    customer_phone: '+966 50 700 1744',
    trip_id: 'tr-2001',
  },
  'CF-104510': {
    customer_name: 'Majed Alharbi',
    customer_phone: '+966 50 700 1510',
    trip_id: 'tr-2001',
  },
  'CF-104655': {
    customer_name: 'Huda Alqahtani',
    customer_phone: '+966 50 700 1655',
    trip_id: 'tr-2001',
  },
  'CF-104102': {
    customer_name: 'Faisal Aldosari',
    customer_phone: '+966 50 700 1102',
    trip_id: 'tr-2001',
  },
}

const ACTIVE_STATUSES: RequestStatus[] = ['confirmed', 'picked_up', 'in_transit']
const LOAD_MS = 320
/** First load of this id fails once so the error + retry UI can be exercised locally. */
const ERROR_ONCE_ID = 'CF-SHIP-FAIL'
const errorShown = new Set<string>()

function packageVolumeM3(item: ShipmentPackage): number {
  return (item.lengthCm * item.widthCm * item.heightCm * item.quantity) / 1_000_000
}

function toCarrierPackages(items: ShipmentPackage[]): CarrierShipmentPackage[] {
  return items.map((item) => ({
    description: item.description,
    length_cm: item.lengthCm,
    width_cm: item.widthCm,
    height_cm: item.heightCm,
    quantity: item.quantity,
    weight_kg: item.weightKg,
  }))
}

function buildShipment(id: string): CarrierShipment | null {
  const request = getPreviewRequestDetail(id)
  const meta = CARRIER_SHIPMENT_META[id]
  if (!request || !meta) {
    return null
  }
  const tracking = getPreviewShipmentTracking(id)
  const total_weight = request.packages.reduce((sum, item) => sum + item.weightKg * item.quantity, 0)
  const total_volume = request.packages.reduce((sum, item) => sum + packageVolumeM3(item), 0)
  return {
    shipment_id: request.id,
    ref_no: request.refNo,
    customer_name: meta.customer_name,
    customer_phone: meta.customer_phone,
    pickup_address: request.pickupAddress,
    pickup_city: request.pickupCity,
    delivery_address: request.destinationAddress,
    delivery_city: request.destinationCity,
    preferred_pickup_date: request.preferredPickupDate,
    packages: toCarrierPackages(request.packages),
    total_weight,
    total_volume,
    status: request.status,
    status_history: tracking?.events.map((event) => ({ ...event })) ?? [],
    transport_document_number: tracking?.transportDocument ?? null,
    created_at: tracking?.createdAt ?? null,
    trip_id: meta.trip_id,
  }
}

export function getCarrierShipment(id: string): CarrierShipment | null {
  return buildShipment(id)
}

/** Active and recently delivered carrier demo shipments. */
export function listCarrierShipments(): CarrierShipment[] {
  return Object.keys(CARRIER_SHIPMENT_META)
    .map((id) => buildShipment(id))
    .filter((row): row is CarrierShipment => row !== null)
}

export function listActiveCarrierShipments(): CarrierShipment[] {
  return listCarrierShipments().filter((row) => ACTIVE_STATUSES.includes(row.status))
}

export function listCarrierShipmentsForTrip(tripId: string): CarrierShipment[] {
  return listCarrierShipments().filter((row) => row.trip_id === tripId)
}

export function nextShipmentStatus(status: RequestStatus): RequestStatus | null {
  return nextCarrierAdvanceStatus(status)
}

/** Simulated async load for loading / empty / error UI. No network. */
export function loadCarrierShipment(id: string): Promise<CarrierShipment | null> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id === ERROR_ONCE_ID && !errorShown.has(id)) {
        errorShown.add(id)
        reject(new Error('mock_shipment_failed'))
        return
      }
      resolve(getCarrierShipment(id))
    }, LOAD_MS)
  })
}

export function advanceCarrierShipment(
  id: string,
  options?: { transportDocument?: string },
): CarrierShipment {
  advancePreviewShipmentStatus(id, options)
  const next = getCarrierShipment(id)
  if (!next) {
    throw new Error('not_found')
  }
  return next
}
