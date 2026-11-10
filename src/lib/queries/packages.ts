/**
 * packages — lines on a shipment request (UC-03).
 *
 * No package RPC. Insert, update, and delete are allowed only while the
 * parent request is still 'open' (owns_request with p_only_open).
 * insertRequestPackages writes lines for a request the customer just created
 * and sets dimension_source to 'manual'.
 * Columns: request_id, description, length_cm, width_cm, height_cm,
 * weight_kg, quantity, dimension_source.
 * Dimensions and weight must be > 0. quantity >= 1.
 * For this phase set dimension_source to 'manual'. 'estimated' is Phase 2.
 *
 * Do not call Supabase in preview mode.
 */

import { supabase } from '@/lib/supabase'

export type ShipmentPackage = {
  id: string
  description: string
  lengthCm: number
  widthCm: number
  heightCm: number
  weightKg: number
  quantity: number
}

export type NewPackageInput = {
  description: string
  lengthCm: number
  widthCm: number
  heightCm: number
  weightKg: number
  quantity: number
}

function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

/** Codes are mapped to English in requestErrorText. */
export function validateNewPackage(input: NewPackageInput): string | null {
  if (input.description.trim() === '') {
    return 'package_description'
  }
  if (!isPositive(input.lengthCm) || !isPositive(input.widthCm) || !isPositive(input.heightCm)) {
    return 'package_size'
  }
  if (!isPositive(input.weightKg)) {
    return 'package_weight'
  }
  if (!Number.isSafeInteger(input.quantity) || input.quantity < 1) {
    return 'package_quantity'
  }
  return null
}

function readNumber(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function parsePackage(value: unknown): ShipmentPackage | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  const lengthCm = readNumber(row.length_cm)
  const widthCm = readNumber(row.width_cm)
  const heightCm = readNumber(row.height_cm)
  const weightKg = readNumber(row.weight_kg)
  const quantity = readNumber(row.quantity)
  if (typeof row.id !== 'string' || lengthCm === null || widthCm === null || heightCm === null || weightKg === null || quantity === null) {
    return null
  }
  return {
    id: row.id,
    description: readText(row.description),
    lengthCm,
    widthCm,
    heightCm,
    weightKg,
    quantity,
  }
}

export async function listRequestPackages(requestId: string): Promise<ShipmentPackage[]> {
  if (requestId.trim() === '' || requestId === 'preview') {
    throw new Error('A real request id is required')
  }
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { data, error } = await supabase
    .from('packages')
    .select('id, description, length_cm, width_cm, height_cm, weight_kg, quantity')
    .eq('request_id', requestId)
    .order('id', { ascending: true })
  if (error) {
    throw new Error(error.message)
  }
  if (!Array.isArray(data)) {
    return []
  }
  return data.flatMap((row) => {
    const parsed = parsePackage(row)
    return parsed ? [parsed] : []
  })
}

/**
 * Inserts every package for a request that is still open.
 * Callers must validate the full list before inserting the parent request.
 */
export async function insertRequestPackages(requestId: string, packages: NewPackageInput[]): Promise<void> {
  if (requestId.trim() === '' || requestId === 'preview') {
    throw new Error('A real request id is required')
  }
  if (packages.length === 0) {
    throw new Error('packages_required')
  }
  for (const item of packages) {
    const invalid = validateNewPackage(item)
    if (invalid) {
      throw new Error(invalid)
    }
  }
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }
  const { error } = await supabase.from('packages').insert(
    packages.map((item) => ({
      request_id: requestId,
      description: item.description.trim(),
      length_cm: item.lengthCm,
      width_cm: item.widthCm,
      height_cm: item.heightCm,
      weight_kg: item.weightKg,
      quantity: item.quantity,
      dimension_source: 'manual',
    })),
  )
  if (error) {
    throw new Error(error.message)
  }
}
