/**
 * In-memory vehicles for the carrier frontend / preview phase.
 * Not database rows. Do not send them to Supabase.
 */

import { t } from '@/lib/i18n'

export type PreviewVehicle = {
  id: string
  vehicleType: string
  plateNumber: string
  cargoLengthCm: number
  cargoWidthCm: number
  cargoHeightCm: number
  maxPayloadKg: number
}

export type VehicleInput = {
  vehicleType: string
  plateNumber: string
  cargoLengthCm: string
  cargoWidthCm: string
  cargoHeightCm: string
  maxPayloadKg: string
}

export type VehicleFieldErrors = Partial<Record<keyof VehicleInput, string>>

const vehicles: PreviewVehicle[] = [
  {
    id: 'vh-1001',
    vehicleType: 'Box truck',
    plateNumber: 'RUH 4821',
    cargoLengthCm: 420,
    cargoWidthCm: 210,
    cargoHeightCm: 220,
    maxPayloadKg: 3500,
  },
]

function copy(row: PreviewVehicle): PreviewVehicle {
  return { ...row }
}

function parsePositive(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') {
    return null
  }
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}

export function listPreviewVehicles(): PreviewVehicle[] {
  return vehicles.map(copy)
}

export function getPreviewVehicle(id: string): PreviewVehicle | null {
  const row = vehicles.find((vehicle) => vehicle.id === id)
  return row ? copy(row) : null
}

/** Cargo volume in m³ from stored centimetres. */
export function vehicleCargoVolumeM3(vehicle: PreviewVehicle): number {
  return (vehicle.cargoLengthCm * vehicle.cargoWidthCm * vehicle.cargoHeightCm) / 1_000_000
}

export function validateVehicleInput(input: VehicleInput): VehicleFieldErrors {
  const errors: VehicleFieldErrors = {}
  if (input.vehicleType.trim() === '') {
    errors.vehicleType = t('carrier.vehicleTypeRequired')
  }
  if (input.plateNumber.trim() === '') {
    errors.plateNumber = t('carrier.plateRequired')
  } else {
    const plate = input.plateNumber.trim().toLowerCase()
    if (vehicles.some((row) => row.plateNumber.trim().toLowerCase() === plate)) {
      errors.plateNumber = t('carrier.plateDuplicate')
    }
  }
  if (parsePositive(input.cargoLengthCm) === null) {
    errors.cargoLengthCm = t('carrier.vehicleLengthInvalid')
  }
  if (parsePositive(input.cargoWidthCm) === null) {
    errors.cargoWidthCm = t('carrier.vehicleWidthInvalid')
  }
  if (parsePositive(input.cargoHeightCm) === null) {
    errors.cargoHeightCm = t('carrier.vehicleHeightInvalid')
  }
  if (parsePositive(input.maxPayloadKg) === null) {
    errors.maxPayloadKg = t('carrier.vehiclePayloadInvalid')
  }
  return errors
}

export function createPreviewVehicle(input: VehicleInput): PreviewVehicle {
  const errors = validateVehicleInput(input)
  if (Object.keys(errors).length > 0) {
    throw new Error('invalid')
  }
  const lengthCm = parsePositive(input.cargoLengthCm)
  const widthCm = parsePositive(input.cargoWidthCm)
  const heightCm = parsePositive(input.cargoHeightCm)
  const payloadKg = parsePositive(input.maxPayloadKg)
  if (lengthCm === null || widthCm === null || heightCm === null || payloadKg === null) {
    throw new Error('invalid')
  }
  const row: PreviewVehicle = {
    id: `vh-${Date.now()}`,
    vehicleType: input.vehicleType.trim(),
    plateNumber: input.plateNumber.trim(),
    cargoLengthCm: lengthCm,
    cargoWidthCm: widthCm,
    cargoHeightCm: heightCm,
    maxPayloadKg: payloadKg,
  }
  vehicles.unshift(row)
  return copy(row)
}
