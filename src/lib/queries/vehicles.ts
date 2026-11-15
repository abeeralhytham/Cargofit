/**
 * vehicles — the carrier's own vehicles (UC-08).
 *
 * Direct insert, update, and delete. RLS: carrier_id = auth.uid(), and
 * writes also require has_role('carrier'). There is no vehicle RPC.
 * Columns: vehicle_type (text, not an enum), plate_number (unique),
 * cargo_length_cm, cargo_width_cm, cargo_height_cm, max_payload_kg.
 * Cargo dimensions and payload must be greater than 0.
 *
 * Do not call Supabase in preview mode.
 * Preview rows live in src/lib/preview-vehicles.ts.
 */

import { supabase } from '@/lib/supabase'

export type CarrierVehicle = {
  id: string
  vehicleType: string
  plateNumber: string
  cargoLengthCm: number
  cargoWidthCm: number
  cargoHeightCm: number
  maxPayloadKg: number
}

export type NewCarrierVehicle = {
  vehicleType: string
  plateNumber: string
  cargoLengthCm: number
  cargoWidthCm: number
  cargoHeightCm: number
  maxPayloadKg: number
}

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

function parseVehicle(value: unknown): CarrierVehicle | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  const lengthCm = readNumber(row.cargo_length_cm)
  const widthCm = readNumber(row.cargo_width_cm)
  const heightCm = readNumber(row.cargo_height_cm)
  const payloadKg = readNumber(row.max_payload_kg)
  if (
    typeof row.id !== 'string' ||
    lengthCm === null ||
    widthCm === null ||
    heightCm === null ||
    payloadKg === null
  ) {
    return null
  }
  return {
    id: row.id,
    vehicleType: readText(row.vehicle_type),
    plateNumber: readText(row.plate_number),
    cargoLengthCm: lengthCm,
    cargoWidthCm: widthCm,
    cargoHeightCm: heightCm,
    maxPayloadKg: payloadKg,
  }
}

function parseVehicles(data: unknown): CarrierVehicle[] {
  if (!Array.isArray(data)) {
    return []
  }
  const rows = data.flatMap((row) => {
    const parsed = parseVehicle(row)
    return parsed ? [parsed] : []
  })
  if (data.length > 0 && rows.length === 0) {
    throw new Error('Could not read vehicles')
  }
  return rows
}

const VEHICLE_COLUMNS =
  'id, vehicle_type, plate_number, cargo_length_cm, cargo_width_cm, cargo_height_cm, max_payload_kg'

export async function listCarrierVehicles(carrierId: string): Promise<CarrierVehicle[]> {
  assertRealCarrier(carrierId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { data, error } = await supabase
    .from('vehicles')
    .select(VEHICLE_COLUMNS)
    .eq('carrier_id', carrierId)
    .order('plate_number', { ascending: true })
  if (error) {
    throw new Error(error.message)
  }
  return parseVehicles(data)
}

export async function insertCarrierVehicle(carrierId: string, input: NewCarrierVehicle): Promise<CarrierVehicle> {
  assertRealCarrier(carrierId)
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { data, error } = await supabase
    .from('vehicles')
    .insert({
      carrier_id: carrierId,
      vehicle_type: input.vehicleType,
      plate_number: input.plateNumber,
      cargo_length_cm: input.cargoLengthCm,
      cargo_width_cm: input.cargoWidthCm,
      cargo_height_cm: input.cargoHeightCm,
      max_payload_kg: input.maxPayloadKg,
    })
    .select(VEHICLE_COLUMNS)
    .maybeSingle()
  if (error) {
    throw new Error(error.message)
  }
  const created = parseVehicle(data)
  if (!created) {
    throw new Error('not_found')
  }
  return created
}
