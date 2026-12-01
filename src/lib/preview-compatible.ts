/**
 * Preview stand-in for compatible_requests.
 * Not used when Supabase is configured. Do not send these rows to the database.
 *
 * Live matching stays in the compatible_requests RPC. This filter only fills
 * the preview screens: pickup and destination within the trip radius, preferred
 * pickup within two days of departure, and totals within the free weight and
 * volume. Extra distance is the straight-line gap between the trip city and
 * the request city. Same city is 0 km.
 */

import { getPreviewTrip, listPreviewTrips, tripVehicleLabel, type PreviewTrip } from '@/lib/preview-trips'
import type { ShipmentPackage } from '@/lib/queries/packages'
import {
  activeTripTiming,
  type CarrierTrip,
  type CompatibleRequest,
  type CompatibleRequestDetail,
} from '@/lib/queries/trips'
import { saudiCities, type SaudiCity } from '@/lib/saudi-cities'

const DATE_WINDOW_DAYS = 2

const cityPoint: Record<SaudiCity, { lat: number; lng: number }> = {
  Riyadh: { lat: 24.7136, lng: 46.6753 },
  Jeddah: { lat: 21.5433, lng: 39.1728 },
  Dammam: { lat: 26.4207, lng: 50.0888 },
  Khobar: { lat: 26.2172, lng: 50.1971 },
  Dhahran: { lat: 26.2361, lng: 50.0393 },
  Madinah: { lat: 24.4672, lng: 39.6024 },
  Makkah: { lat: 21.4225, lng: 39.8262 },
  Taif: { lat: 21.2854, lng: 40.426 },
  Abha: { lat: 18.2164, lng: 42.5053 },
  'Khamis Mushait': { lat: 18.3, lng: 42.7333 },
  Tabuk: { lat: 28.3838, lng: 36.555 },
  Hail: { lat: 27.5114, lng: 41.7208 },
  Buraidah: { lat: 26.326, lng: 43.975 },
  Unaizah: { lat: 26.0879, lng: 43.9875 },
  Jazan: { lat: 16.8892, lng: 42.5511 },
  Najran: { lat: 17.4933, lng: 44.1277 },
  Yanbu: { lat: 24.0895, lng: 38.0618 },
  Jubail: { lat: 27.0174, lng: 49.6225 },
  Hofuf: { lat: 25.38, lng: 49.588 },
  'Al Kharj': { lat: 24.1556, lng: 47.312 },
  'Al Baha': { lat: 20.0129, lng: 41.4677 },
  Arar: { lat: 30.9753, lng: 41.0381 },
  Sakaka: { lat: 29.9697, lng: 40.2064 },
}

type PreviewLoad = {
  id: string
  refNo: number
  pickupCity: string
  pickupAddress: string
  destinationCity: string
  destinationAddress: string
  preferredPickupDate: string
  offerSent: boolean
  packages: ShipmentPackage[]
}

function line(
  id: string,
  description: string,
  lengthCm: number,
  widthCm: number,
  heightCm: number,
  weightKg: number,
  quantity: number,
): ShipmentPackage {
  return { id, description, lengthCm, widthCm, heightCm, weightKg, quantity }
}

const loads: PreviewLoad[] = [
  {
    id: 'CF-2101',
    refNo: 2101,
    pickupCity: 'Riyadh',
    pickupAddress: 'Al Olaya, Riyadh',
    destinationCity: 'Jeddah',
    destinationAddress: 'Al Hamra, Jeddah',
    preferredPickupDate: '2026-11-20',
    offerSent: false,
    packages: [
      line('pk-2101a', 'Retail cartons', 60, 40, 40, 18, 4),
      line('pk-2101b', 'Sample box', 30, 30, 25, 6, 2),
    ],
  },
  {
    id: 'CF-2102',
    refNo: 2102,
    pickupCity: 'Riyadh',
    pickupAddress: 'Al Nakheel, Riyadh',
    destinationCity: 'Makkah',
    destinationAddress: 'Aziziyah, Makkah',
    preferredPickupDate: '2026-11-21',
    offerSent: false,
    packages: [line('pk-2102', 'Home appliances', 80, 60, 70, 35, 1)],
  },
  {
    id: 'CF-2103',
    refNo: 2103,
    pickupCity: 'Riyadh',
    pickupAddress: 'Al Malqa, Riyadh',
    destinationCity: 'Jeddah',
    destinationAddress: 'Al Andalus, Jeddah',
    preferredPickupDate: '2026-11-19',
    offerSent: true,
    packages: [line('pk-2103', 'Office furniture', 120, 80, 75, 40, 2)],
  },
  {
    id: 'CF-2191',
    refNo: 2191,
    pickupCity: 'Dammam',
    pickupAddress: 'King Saud Street, Dammam',
    destinationCity: 'Jeddah',
    destinationAddress: 'Al Hamra, Jeddah',
    preferredPickupDate: '2026-11-20',
    offerSent: false,
    packages: [line('pk-2191', 'Packed goods', 50, 40, 40, 12, 2)],
  },
  {
    id: 'CF-2192',
    refNo: 2192,
    pickupCity: 'Riyadh',
    pickupAddress: 'Al Yasmin, Riyadh',
    destinationCity: 'Jeddah',
    destinationAddress: 'Al Rawdah, Jeddah',
    preferredPickupDate: '2026-12-20',
    offerSent: false,
    packages: [line('pk-2192', 'Documents', 35, 25, 10, 4, 1)],
  },
  {
    id: 'CF-2193',
    refNo: 2193,
    pickupCity: 'Riyadh',
    pickupAddress: 'Exit 5, Riyadh',
    destinationCity: 'Jeddah',
    destinationAddress: 'Obhur, Jeddah',
    preferredPickupDate: '2026-11-20',
    offerSent: false,
    packages: [line('pk-2193', 'Machinery', 200, 120, 150, 900, 6)],
  },
]

/** Exported for unit tests. Prefers the longest city name that matches the label. */
export function cityKey(label: string): SaudiCity | null {
  const normalized = label.trim().toLowerCase()
  if (normalized === '') {
    return null
  }
  let best: SaudiCity | null = null
  for (const city of saudiCities) {
    const needle = city.toLowerCase()
    if (normalized === needle || normalized.includes(needle)) {
      if (!best || needle.length > best.length) {
        best = city
      }
    }
  }
  return best
}

/** Exported for unit tests. Great-circle distance in kilometres. */
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

/** Exported for unit tests. Straight-line deadhead between two Saudi city labels. */
export function deadheadKm(tripCity: string, requestCity: string): number | null {
  const from = cityKey(tripCity)
  const to = cityKey(requestCity)
  if (!from || !to) {
    return null
  }
  if (from === to) {
    return 0
  }
  return haversineKm(cityPoint[from], cityPoint[to])
}

/** Exported for unit tests. Calendar day in Asia/Riyadh as YYYY-MM-DD. */
export function riyadhDay(value: string): string | null {
  const dateOnly = /^(\d{4}-\d{2}-\d{2})$/.exec(value.trim())
  if (dateOnly) {
    return dateOnly[1]
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

/** Exported for unit tests. Pickup day minus departure day in whole days. */
export function dayDiff(pickupDate: string, departureAt: string): number | null {
  const pickup = riyadhDay(pickupDate)
  const departure = riyadhDay(departureAt)
  if (!pickup || !departure) {
    return null
  }
  const pickupMs = Date.parse(`${pickup}T00:00:00Z`)
  const departureMs = Date.parse(`${departure}T00:00:00Z`)
  return Math.round((pickupMs - departureMs) / 86_400_000)
}

/** Exported for unit tests. Package count, weight, and volume totals. */
export function cargoTotals(packages: ShipmentPackage[]) {
  return packages.reduce(
    (totals, item) => ({
      count: totals.count + item.quantity,
      weightKg: totals.weightKg + item.weightKg * item.quantity,
      volumeM3: totals.volumeM3 + (item.lengthCm * item.widthCm * item.heightCm * item.quantity) / 1_000_000,
    }),
    { count: 0, weightKg: 0, volumeM3: 0 },
  )
}

/** Exported for unit tests. */
export function round3(value: number): number {
  return Math.round(value * 1000) / 1000
}

type Match = PreviewLoad & { summary: CompatibleRequest }

/** Exported for unit tests. Preview matching rules for one trip. */
export function matches(trip: PreviewTrip): Match[] {
  const rows: Match[] = []
  for (const load of loads) {
    const pickupDeadheadKm = deadheadKm(trip.originCity, load.pickupCity)
    const destinationDeadheadKm = deadheadKm(trip.destinationCity, load.destinationCity)
    const days = dayDiff(load.preferredPickupDate, trip.departureAt)
    if (pickupDeadheadKm === null || destinationDeadheadKm === null || days === null) {
      continue
    }
    if (pickupDeadheadKm > trip.matchingRadiusKm || destinationDeadheadKm > trip.matchingRadiusKm) {
      continue
    }
    if (Math.abs(days) > DATE_WINDOW_DAYS) {
      continue
    }
    const totals = cargoTotals(load.packages)
    if (totals.weightKg > trip.availableWeightKg || totals.volumeM3 > trip.availableVolumeM3) {
      continue
    }
    rows.push({
      ...load,
      summary: {
        requestId: load.id,
        refNo: load.refNo,
        pickupCity: load.pickupCity,
        destinationCity: load.destinationCity,
        preferredPickupDate: load.preferredPickupDate,
        packageCount: totals.count,
        totalWeightKg: round3(totals.weightKg),
        totalVolumeM3: round3(totals.volumeM3),
        pickupDeadheadKm: round3(pickupDeadheadKm),
        destinationDeadheadKm: round3(destinationDeadheadKm),
        daysFromDeparture: days,
        offerSent: load.offerSent,
      },
    })
  }
  rows.sort((a, b) => {
    const detour =
      a.summary.pickupDeadheadKm +
      a.summary.destinationDeadheadKm -
      (b.summary.pickupDeadheadKm + b.summary.destinationDeadheadKm)
    if (detour !== 0) {
      return detour
    }
    return a.summary.requestId.localeCompare(b.summary.requestId)
  })
  return rows
}

export function toCarrierTrip(trip: PreviewTrip): CarrierTrip {
  return {
    id: trip.id,
    originCity: trip.originCity,
    destinationCity: trip.destinationCity,
    departureAt: trip.departureAt,
    arrivalAt: trip.arrivalAt,
    availableWeightKg: trip.availableWeightKg,
    availableVolumeM3: trip.availableVolumeM3,
    vehicleLabel: tripVehicleLabel(trip),
    status: trip.status,
    displayStatus: trip.status === 'active' ? activeTripTiming(trip.departureAt) : trip.status,
  }
}

export function listPreviewCarrierTrips(): CarrierTrip[] {
  return listPreviewTrips()
    .filter((trip) => trip.status === 'active')
    .sort((a, b) => a.departureAt.localeCompare(b.departureAt))
    .map(toCarrierTrip)
}

export function listPreviewCompatibleRequests(tripId: string): CompatibleRequest[] {
  const trip = getPreviewTrip(tripId)
  if (!trip || trip.status !== 'active') {
    return []
  }
  return matches(trip).map((row) => row.summary)
}

function toDetail(trip: PreviewTrip, load: PreviewLoad, summary: CompatibleRequest): CompatibleRequestDetail {
  return {
    ...summary,
    pickupAddress: load.pickupAddress,
    destinationAddress: load.destinationAddress,
    packages: load.packages.map((item) => ({ ...item })),
    trip: toCarrierTrip(trip),
  }
}

export type PreviewOfferCase =
  | { status: 'incompatible' }
  | { status: 'capacity'; detail: CompatibleRequestDetail }
  | { status: 'open'; detail: CompatibleRequestDetail }
  | { status: 'sent'; detail: CompatibleRequestDetail }

/** Why a preview request can or cannot take an offer on this trip. Does not write anything. */
export function previewOfferCase(tripId: string, requestId: string): PreviewOfferCase {
  const trip = getPreviewTrip(tripId)
  const load = loads.find((item) => item.id === requestId)
  if (!trip || trip.status !== 'active' || !load) {
    return { status: 'incompatible' }
  }
  const pickupDeadheadKm = deadheadKm(trip.originCity, load.pickupCity)
  const destinationDeadheadKm = deadheadKm(trip.destinationCity, load.destinationCity)
  const days = dayDiff(load.preferredPickupDate, trip.departureAt)
  if (
    pickupDeadheadKm === null ||
    destinationDeadheadKm === null ||
    days === null ||
    pickupDeadheadKm > trip.matchingRadiusKm ||
    destinationDeadheadKm > trip.matchingRadiusKm ||
    Math.abs(days) > DATE_WINDOW_DAYS
  ) {
    return { status: 'incompatible' }
  }
  const totals = cargoTotals(load.packages)
  const detail = toDetail(trip, load, {
    requestId: load.id,
    refNo: load.refNo,
    pickupCity: load.pickupCity,
    destinationCity: load.destinationCity,
    preferredPickupDate: load.preferredPickupDate,
    packageCount: totals.count,
    totalWeightKg: round3(totals.weightKg),
    totalVolumeM3: round3(totals.volumeM3),
    pickupDeadheadKm: round3(pickupDeadheadKm),
    destinationDeadheadKm: round3(destinationDeadheadKm),
    daysFromDeparture: days,
    offerSent: load.offerSent,
  })
  if (totals.weightKg > trip.availableWeightKg || totals.volumeM3 > trip.availableVolumeM3) {
    return { status: 'capacity', detail }
  }
  return { status: load.offerSent ? 'sent' : 'open', detail }
}

/** Marks one preview request as offered. Rejects a trip that does not fit. */
export function markPreviewOfferSent(tripId: string, requestId: string): PreviewOfferCase {
  const current = previewOfferCase(tripId, requestId)
  if (current.status !== 'open') {
    return current
  }
  const load = loads.find((item) => item.id === requestId)
  if (!load) {
    return { status: 'incompatible' }
  }
  load.offerSent = true
  return { status: 'sent', detail: { ...current.detail, offerSent: true } }
}

/** Clears the Browse "offer sent" flag after a pending offer is withdrawn. */
export function clearPreviewOfferSent(requestId: string): void {
  const load = loads.find((item) => item.id === requestId)
  if (load) {
    load.offerSent = false
  }
}

export function getPreviewCompatibleDetail(tripId: string, requestId: string): CompatibleRequestDetail | null {
  const offer = previewOfferCase(tripId, requestId)
  if (offer.status === 'open' || offer.status === 'sent') {
    return offer.detail
  }
  return null
}
