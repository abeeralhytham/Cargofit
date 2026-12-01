/**
 * City coordinates for the read-only route map.
 * Names are matched against cities.name_en only. No coordinates are stored here.
 * Preview mode (Supabase not configured) returns no rows, so the map stays hidden.
 */

import { isSupabaseConfigured, supabase } from '@/lib/supabase'

export type CityCoordinate = {
  nameEn: string
  nameAr: string
  lat: number
  lng: number
}

let cachedCities: CityCoordinate[] | null = null
let pendingLoad: Promise<CityCoordinate[]> | null = null

function normalizeCityName(name: string): string {
  return name.trim().toLowerCase()
}

function findExact(name: string, cities: readonly CityCoordinate[]): CityCoordinate | null {
  const key = normalizeCityName(name)
  if (key === '') {
    return null
  }
  for (const city of cities) {
    if (normalizeCityName(city.nameEn) === key) {
      return city
    }
  }
  return null
}

/**
 * Match a stored city string to one row.
 * Exact name_en (case-insensitive, trimmed) wins.
 * If that misses and the text contains commas, each comma-separated part is tried in order.
 */
export function matchCityName(name: string, cities: readonly CityCoordinate[]): CityCoordinate | null {
  const exact = findExact(name, cities)
  if (exact) {
    return exact
  }
  if (!name.includes(',')) {
    return null
  }
  for (const part of name.split(',')) {
    const match = findExact(part, cities)
    if (match) {
      return match
    }
  }
  return null
}

function readNumber(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function parseCity(value: unknown): CityCoordinate | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  const nameEn = typeof row.name_en === 'string' ? row.name_en.trim() : ''
  const nameAr = typeof row.name_ar === 'string' ? row.name_ar.trim() : ''
  const lat = readNumber(row.lat)
  const lng = readNumber(row.lng)
  if (nameEn === '' || lat === null || lng === null) {
    return null
  }
  return { nameEn, nameAr, lat, lng }
}

async function readCities(): Promise<CityCoordinate[]> {
  if (supabase === null) {
    return []
  }
  const { data, error } = await supabase.from('cities').select('name_en, name_ar, lat, lng')
  if (error) {
    throw error
  }
  if (!Array.isArray(data)) {
    return []
  }
  return data.flatMap((row) => {
    const city = parseCity(row)
    return city ? [city] : []
  })
}

/** Session cache of cities. Empty when Supabase is not configured, or when the read fails. */
export async function loadCityCoordinates(): Promise<readonly CityCoordinate[]> {
  if (!isSupabaseConfigured || supabase === null) {
    return []
  }
  if (cachedCities) {
    return cachedCities
  }
  if (pendingLoad) {
    return pendingLoad
  }
  const load = readCities()
  pendingLoad = load
  try {
    const cities = await load
    cachedCities = cities
    return cities
  } catch {
    return []
  } finally {
    if (pendingLoad === load) {
      pendingLoad = null
    }
  }
}
