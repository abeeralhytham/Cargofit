/**
 * In-memory trips for the carrier frontend / preview phase.
 * Not database rows. Do not send them to Supabase.
 */

import { t } from '@/lib/i18n'
import { parsePositiveAmount } from '@/lib/user-number'
import {
  getPreviewVehicle,
  listPreviewVehicles,
  vehicleCargoVolumeM3,
  type PreviewVehicle,
} from '@/lib/preview-vehicles'
import { riyadhToday } from '@/lib/queries/requests'

export type TripStoreStatus = 'active' | 'completed' | 'cancelled'
export type TripDisplayStatus = 'upcoming' | 'active' | 'completed' | 'cancelled'

export type PreviewTrip = {
  id: string
  vehicleId: string
  originCity: string
  destinationCity: string
  departureAt: string
  arrivalAt: string
  availableWeightKg: number
  availableVolumeM3: number
  matchingRadiusKm: number
  status: TripStoreStatus
}

export type TripInput = {
  vehicleId: string
  originCity: string
  destinationCity: string
  departureAt: string
  arrivalAt: string
  availableWeightKg: string
  availableVolumeM3: string
  matchingRadiusKm: string
}

export type TripFieldErrors = Partial<Record<keyof TripInput, string>>

const trips: PreviewTrip[] = [
  {
    id: 'tr-2001',
    vehicleId: 'vh-1001',
    originCity: 'Riyadh',
    destinationCity: 'Jeddah',
    departureAt: '2026-11-20T08:00:00+03:00',
    arrivalAt: '2026-11-20T18:00:00+03:00',
    availableWeightKg: 1800,
    availableVolumeM3: 12,
    matchingRadiusKm: 100,
    status: 'active',
  },
]

function copy(row: PreviewTrip): PreviewTrip {
  return { ...row }
}

/** Shared by trip validation and create. Exported for unit tests. */
export function parsePositive(value: string): number | null {
  return parsePositiveAmount(value)
}

/** Shared by trip validation and create. Exported for unit tests. */
export function parseDateTime(value: string): Date | null {
  const trimmed = value.trim()
  if (trimmed === '') {
    return null
  }
  let normalized = trimmed.includes('T') ? trimmed : trimmed.replace(' ', 'T')
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)) {
    normalized = `${normalized}:00`
  }
  if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(normalized)) {
    normalized = `${normalized}+03:00`
  }
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

function toIso(date: Date): string {
  return date.toISOString()
}

export function listPreviewTrips(): PreviewTrip[] {
  return trips.map(copy)
}

export function getPreviewTrip(id: string): PreviewTrip | null {
  const row = trips.find((trip) => trip.id === id)
  return row ? copy(row) : null
}

export function tripDisplayStatus(trip: PreviewTrip, now = new Date()): TripDisplayStatus {
  if (trip.status === 'completed') {
    return 'completed'
  }
  if (trip.status === 'cancelled') {
    return 'cancelled'
  }
  const departure = new Date(trip.departureAt)
  if (!Number.isNaN(departure.getTime()) && departure.getTime() > now.getTime()) {
    return 'upcoming'
  }
  return 'active'
}

export function tripVehicleLabel(trip: PreviewTrip): string {
  const vehicle = getPreviewVehicle(trip.vehicleId)
  if (!vehicle) {
    return t('carrier.vehicleUnavailable')
  }
  return `${vehicle.vehicleType} · ${vehicle.plateNumber}`
}

export function validateTripInput(
  input: TripInput,
  vehicleIds?: readonly string[],
  selectedVehicle?: Pick<PreviewVehicle, 'maxPayloadKg' | 'cargoLengthCm' | 'cargoWidthCm' | 'cargoHeightCm'> | null,
): TripFieldErrors {
  const errors: TripFieldErrors = {}
  const allowed = vehicleIds ?? listPreviewVehicles().map((vehicle) => vehicle.id)
  const vehicleId = input.vehicleId.trim()
  if (allowed.length === 0) {
    errors.vehicleId = t('carrier.tripVehicleRequired')
  } else if (vehicleId === '' || !allowed.includes(vehicleId)) {
    errors.vehicleId = t('carrier.tripChooseVehicle')
  }

  if (input.originCity.trim() === '') {
    errors.originCity = t('carrier.tripChooseOrigin')
  }
  if (input.destinationCity.trim() === '') {
    errors.destinationCity = t('carrier.tripChooseDestination')
  }
  if (
    input.originCity.trim() !== '' &&
    input.destinationCity.trim() !== '' &&
    input.originCity.trim().toLowerCase() === input.destinationCity.trim().toLowerCase()
  ) {
    errors.destinationCity = t('carrier.tripDifferentCities')
  }

  const departure = parseDateTime(input.departureAt)
  const arrival = parseDateTime(input.arrivalAt)
  if (!departure) {
    errors.departureAt = t('carrier.tripDepartureFormat')
  } else {
    const today = riyadhToday()
    const departureDay = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Riyadh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(departure)
    if (departureDay < today) {
      errors.departureAt = t('carrier.tripDeparturePast')
    }
  }
  if (!arrival) {
    errors.arrivalAt = t('carrier.tripArrivalFormat')
  } else if (departure && arrival.getTime() < departure.getTime()) {
    errors.arrivalAt = t('carrier.tripArrivalBeforeDeparture')
  }

  const weight = parsePositive(input.availableWeightKg)
  const volume = parsePositive(input.availableVolumeM3)
  const radius = parsePositive(input.matchingRadiusKm)
  const vehicle = selectedVehicle !== undefined ? selectedVehicle : getPreviewVehicle(input.vehicleId)

  if (weight === null) {
    errors.availableWeightKg = t('carrier.tripWeightInvalid')
  } else if (vehicle && weight > vehicle.maxPayloadKg) {
    errors.availableWeightKg = t('carrier.tripWeightExceeds', { max: vehicle.maxPayloadKg })
  }

  if (volume === null) {
    errors.availableVolumeM3 = t('carrier.tripVolumeInvalid')
  } else if (vehicle) {
    const maxVolume = Number(vehicleCargoVolumeM3(vehicle).toFixed(3))
    if (volume > maxVolume) {
      errors.availableVolumeM3 = t('carrier.tripVolumeExceeds', { max: maxVolume })
    }
  }

  if (radius === null) {
    errors.matchingRadiusKm = t('carrier.tripRadiusInvalid')
  }

  return errors
}

export function createPreviewTrip(input: TripInput): PreviewTrip {
  const errors = validateTripInput(input)
  if (Object.keys(errors).length > 0) {
    throw new Error('invalid')
  }
  const departure = parseDateTime(input.departureAt)
  const arrival = parseDateTime(input.arrivalAt)
  const weight = parsePositive(input.availableWeightKg)
  const volume = parsePositive(input.availableVolumeM3)
  const radius = parsePositive(input.matchingRadiusKm)
  if (!departure || !arrival || weight === null || volume === null || radius === null) {
    throw new Error('invalid')
  }
  const row: PreviewTrip = {
    id: `tr-${Date.now()}`,
    vehicleId: input.vehicleId.trim(),
    originCity: input.originCity.trim(),
    destinationCity: input.destinationCity.trim(),
    departureAt: toIso(departure),
    arrivalAt: toIso(arrival),
    availableWeightKg: weight,
    availableVolumeM3: volume,
    matchingRadiusKm: radius,
    status: 'active',
  }
  trips.unshift(row)
  return copy(row)
}

export function completePreviewTrip(id: string): PreviewTrip {
  const row = trips.find((trip) => trip.id === id)
  if (!row) {
    throw new Error('not_found')
  }
  if (row.status !== 'active') {
    throw new Error('closed')
  }
  row.status = 'completed'
  return copy(row)
}

export function cancelPreviewTrip(id: string): PreviewTrip {
  const row = trips.find((trip) => trip.id === id)
  if (!row) {
    throw new Error('not_found')
  }
  if (row.status !== 'active') {
    throw new Error('closed')
  }
  row.status = 'cancelled'
  return copy(row)
}

export function vehicleOptionLabel(vehicle: PreviewVehicle): string {
  return `${vehicle.vehicleType} · ${vehicle.plateNumber}`
}
