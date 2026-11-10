/**
 * packages — lines on a shipment request (UC-03).
 *
 * No package RPC. Insert, update, and delete are allowed only while the
 * parent request is still 'open' (owns_request with p_only_open).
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
