import { acceptMockOffer } from '@/lib/preview-offers'
import { validateNewPackage, type NewPackageInput, type ShipmentPackage } from '@/lib/queries/packages'
import {
  cancellationWindow,
  validateRequestEdits,
  type CustomerRequestDetail,
  type CustomerRequestSummary,
  type RequestEdits,
  type RequestStatus,
} from '@/lib/queries/requests'
import type { ShipmentCarrier, StatusEvent } from '@/lib/queries/status'

/**
 * In-memory shipment requests for preview mode only.
 * These are not database rows. Do not send them to Supabase.
 * Mutations update this session store so the list and the details stay in sync.
 */

type PreviewRequest = Omit<CustomerRequestDetail, 'createdAt'>

const previewRequests: PreviewRequest[] = [
  {
    id: 'CF-104900',
    refNo: 101,
    pickupCity: 'Riyadh',
    pickupAddress: 'Olaya Street, Al Olaya',
    destinationCity: 'Khobar',
    destinationAddress: 'King Abdullah Corniche',
    preferredPickupDate: '2026-11-12',
    status: 'open',
    offersCount: 0,
    cancellation: null,
    packages: [
      packageLine('p1', 'Retail cartons', 60, 40, 40, 18, 2),
      packageLine('p2', 'Sample box', 30, 30, 30, 6, 1),
    ],
  },
  {
    id: 'CF-104821',
    refNo: 102,
    pickupCity: 'Diriyah, Riyadh',
    pickupAddress: 'At-Turaif, Diriyah',
    destinationCity: 'Al Hamra, Jeddah',
    destinationAddress: 'Al Hamra Plaza',
    preferredPickupDate: '2026-10-19',
    status: 'offered',
    offersCount: 3,
    cancellation: null,
    packages: [packageLine('p3', 'Office furniture', 120, 80, 75, 90, 2)],
  },
  {
    id: 'CF-104744',
    refNo: 103,
    pickupCity: 'Jeddah',
    pickupAddress: 'Al Andalus, Jeddah',
    destinationCity: 'Riyadh',
    destinationAddress: 'Al Nakheel, Riyadh',
    preferredPickupDate: '2026-10-16',
    status: 'confirmed',
    offersCount: 1,
    cancellation: null,
    packages: [packageLine('p4', 'Home appliances', 80, 60, 70, 40, 1)],
  },
  {
    id: 'CF-104510',
    refNo: 104,
    pickupCity: 'Dammam',
    pickupAddress: 'King Saud Street, Dammam',
    destinationCity: 'Riyadh',
    destinationAddress: 'Al Malqa, Riyadh',
    preferredPickupDate: '2026-10-14',
    status: 'picked_up',
    offersCount: 1,
    cancellation: null,
    packages: [packageLine('p5', 'Packed goods', 50, 40, 40, 22, 3)],
  },
  {
    id: 'CF-104655',
    refNo: 105,
    pickupCity: 'Riyadh',
    pickupAddress: 'Exit 10, Riyadh',
    destinationCity: 'Dammam',
    destinationAddress: 'Al Faisaliyah, Dammam',
    preferredPickupDate: '2026-10-13',
    status: 'in_transit',
    offersCount: 1,
    cancellation: null,
    packages: [packageLine('p6', 'Retail cartons', 55, 40, 35, 24, 4)],
  },
  {
    id: 'CF-104102',
    refNo: 106,
    pickupCity: 'Riyadh',
    pickupAddress: 'Al Yasmin, Riyadh',
    destinationCity: 'Madinah',
    destinationAddress: 'Quba, Madinah',
    preferredPickupDate: '2026-10-04',
    status: 'delivered',
    offersCount: 2,
    cancellation: null,
    packages: [packageLine('p7', 'Home appliances', 70, 50, 60, 40, 1)],
  },
  {
    id: 'CF-104330',
    refNo: 107,
    pickupCity: 'Riyadh',
    pickupAddress: 'Al Murabba, Riyadh',
    destinationCity: 'Abha',
    destinationAddress: 'Al Manhal, Abha',
    preferredPickupDate: '2026-09-28',
    status: 'cancelled',
    offersCount: 0,
    cancellation: 'free',
    packages: [packageLine('p8', 'Documents', 35, 25, 10, 4, 1)],
  },
]

type PreviewTracking = {
  createdAt: string
  events: StatusEvent[]
  transportDocument: string | null
  carrier: ShipmentCarrier | null
}

const previewTracking = new Map<string, PreviewTracking>([
  ['CF-104900', track('2026-11-11T09:00:00+03:00', [], null, null)],
  [
    'CF-104821',
    track('2026-10-18T09:30:00+03:00', [{ status: 'offered', at: '2026-10-18T16:00:00+03:00' }], null, null),
  ],
  [
    'CF-104744',
    track(
      '2026-10-15T08:00:00+03:00',
      [
        { status: 'offered', at: '2026-10-15T13:00:00+03:00' },
        { status: 'confirmed', at: '2026-10-15T18:00:00+03:00' },
      ],
      null,
      { name: 'Nora Alsaleh', phone: '+966500000744', vehicleType: 'Box truck' },
    ),
  ],
  [
    'CF-104510',
    track(
      '2026-10-13T08:00:00+03:00',
      [
        { status: 'offered', at: '2026-10-13T12:00:00+03:00' },
        { status: 'confirmed', at: '2026-10-13T15:00:00+03:00' },
        { status: 'picked_up', at: '2026-10-14T08:30:00+03:00' },
      ],
      'TD-510482',
      { name: 'Omar Alqahtani', phone: '+966500000510', vehicleType: 'Flatbed' },
    ),
  ],
  [
    'CF-104655',
    track(
      '2026-10-12T09:00:00+03:00',
      [
        { status: 'offered', at: '2026-10-12T14:00:00+03:00' },
        { status: 'confirmed', at: '2026-10-12T18:30:00+03:00' },
        { status: 'picked_up', at: '2026-10-13T16:00:00+03:00' },
        { status: 'in_transit', at: '2026-10-13T18:10:00+03:00' },
      ],
      'TD-655219',
      { name: 'Sara Alharbi', phone: '+966500000655', vehicleType: 'Box truck' },
    ),
  ],
  [
    'CF-104102',
    track(
      '2026-10-02T10:00:00+03:00',
      [
        { status: 'offered', at: '2026-10-02T15:00:00+03:00' },
        { status: 'confirmed', at: '2026-10-02T19:00:00+03:00' },
        { status: 'picked_up', at: '2026-10-03T09:00:00+03:00' },
        { status: 'in_transit', at: '2026-10-03T12:30:00+03:00' },
        { status: 'delivered', at: '2026-10-04T17:40:00+03:00' },
      ],
      'TD-102774',
      { name: 'Nora Alsaleh', phone: '+966500000102', vehicleType: 'Box truck' },
    ),
  ],
  [
    'CF-104330',
    track('2026-09-27T10:00:00+03:00', [{ status: 'cancelled', at: '2026-09-27T19:00:00+03:00' }], null, null),
  ],
])

function track(
  createdAt: string,
  events: StatusEvent[],
  transportDocument: string | null,
  carrier: ShipmentCarrier | null,
): PreviewTracking {
  return { createdAt, events, transportDocument, carrier }
}

function trackingFor(id: string): PreviewTracking {
  const existing = previewTracking.get(id)
  if (existing) {
    return existing
  }
  const created: PreviewTracking = { createdAt: new Date().toISOString(), events: [], transportDocument: null, carrier: null }
  previewTracking.set(id, created)
  return created
}

function stamp(events: StatusEvent[], status: RequestStatus, at: string) {
  if (!events.some((event) => event.status === status)) {
    events.push({ status, at })
  }
}

const CURRENT_ORDER: RequestStatus[] = ['in_transit', 'picked_up', 'confirmed', 'offered', 'open']

export function pickCurrentRequestId(rows: CustomerRequestSummary[]): string | null {
  for (const status of CURRENT_ORDER) {
    const match = rows.find((row) => row.status === status)
    if (match) {
      return match.id
    }
  }
  return rows[0]?.id ?? null
}

export function getPreviewShipmentTracking(id: string): {
  createdAt: string | null
  events: StatusEvent[]
  transportDocument: string | null
  carrier: ShipmentCarrier | null
} | null {
  if (!previewRequests.some((request) => request.id === id)) {
    return null
  }
  const row = trackingFor(id)
  return {
    createdAt: row.createdAt,
    events: row.events.map((event) => ({ ...event })),
    transportDocument: row.transportDocument,
    carrier: row.carrier ? { ...row.carrier } : null,
  }
}

/** Accepts a preview offer and moves an open or offered request to confirmed. */
export function acceptPreviewShipmentOffer(requestId: string, offerId: string) {
  const offers = acceptMockOffer(requestId, offerId)
  const request = previewRequests.find((row) => row.id === requestId)
  const accepted = offers.find((row) => row.id === offerId)
  if (request && (request.status === 'open' || request.status === 'offered')) {
    request.status = 'confirmed'
    request.offersCount = offers.length
  }
  const meta = trackingFor(requestId)
  const at = new Date().toISOString()
  if (!meta.events.some((event) => event.status === 'offered')) {
    stamp(meta.events, 'offered', at)
  }
  stamp(meta.events, 'confirmed', at)
  if (accepted) {
    meta.carrier = {
      name: accepted.carrierName,
      phone: '+966501234567',
      vehicleType: accepted.vehicleType,
    }
  }
  return offers
}

function packageLine(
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

function copyDetail(row: PreviewRequest): CustomerRequestDetail {
  return {
    ...row,
    createdAt: trackingFor(row.id).createdAt,
    packages: row.packages.map((item) => ({ ...item })),
  }
}

function findRequest(id: string): PreviewRequest {
  const row = previewRequests.find((request) => request.id === id)
  if (!row) {
    throw new Error('not_found')
  }
  return row
}

export function getPreviewCustomerRequests(): CustomerRequestSummary[] {
  return previewRequests.map((request) => ({
    id: request.id,
    refNo: request.refNo,
    pickupCity: request.pickupCity,
    destinationCity: request.destinationCity,
    preferredPickupDate: request.preferredPickupDate,
    status: request.status,
    offersCount: request.offersCount,
  }))
}

export function getPreviewRequestDetail(id: string): CustomerRequestDetail | null {
  const row = previewRequests.find((request) => request.id === id)
  return row ? copyDetail(row) : null
}

export function updatePreviewRequest(id: string, edits: RequestEdits): CustomerRequestDetail {
  const row = findRequest(id)
  if (row.status !== 'open') {
    throw new Error('edit_only_open')
  }
  const invalid = validateRequestEdits(edits)
  if (invalid) {
    throw new Error(invalid)
  }
  row.pickupAddress = edits.pickupAddress.trim()
  row.pickupCity = edits.pickupCity.trim()
  row.destinationAddress = edits.destinationAddress.trim()
  row.destinationCity = edits.destinationCity.trim()
  row.preferredPickupDate = edits.preferredPickupDate.trim()
  return copyDetail(row)
}

export function reopenPreviewRequest(id: string): CustomerRequestDetail {
  const row = findRequest(id)
  if (row.status !== 'offered') {
    throw new Error('reopen_only_offered')
  }
  row.status = 'open'
  row.offersCount = 0
  const meta = trackingFor(id)
  meta.events = []
  meta.carrier = null
  meta.transportDocument = null
  return copyDetail(row)
}

function nextPreviewRef(): number {
  return previewRequests.reduce((max, request) => Math.max(max, request.refNo ?? 0), 100) + 1
}

function nextPreviewId(): string {
  const highest = previewRequests.reduce((max, request) => {
    const match = /^CF-(\d+)$/.exec(request.id)
    const value = match ? Number(match[1]) : 0
    return Number.isFinite(value) ? Math.max(max, value) : max
  }, 0)
  return `CF-${highest + 1}`
}

/** In-memory create. Newest row is first so My Requests matches created-at order. */
export function createPreviewRequest(edits: RequestEdits, packages: NewPackageInput[]): CustomerRequestDetail {
  const invalid = validateRequestEdits(edits)
  if (invalid) {
    throw new Error(invalid)
  }
  if (packages.length === 0) {
    throw new Error('packages_required')
  }
  for (const item of packages) {
    const packageError = validateNewPackage(item)
    if (packageError) {
      throw new Error(packageError)
    }
  }
  const id = nextPreviewId()
  const row: PreviewRequest = {
    id,
    refNo: nextPreviewRef(),
    pickupAddress: edits.pickupAddress.trim(),
    pickupCity: edits.pickupCity.trim(),
    destinationAddress: edits.destinationAddress.trim(),
    destinationCity: edits.destinationCity.trim(),
    preferredPickupDate: edits.preferredPickupDate.trim(),
    status: 'open',
    offersCount: 0,
    cancellation: null,
    packages: packages.map((item, index) =>
      packageLine(
        `${id}-p${index + 1}`,
        item.description.trim(),
        item.lengthCm,
        item.widthCm,
        item.heightCm,
        item.weightKg,
        item.quantity,
      ),
    ),
  }
  previewRequests.unshift(row)
  trackingFor(id)
  return copyDetail(row)
}

export function cancelPreviewRequest(id: string): CustomerRequestDetail {
  const row = findRequest(id)
  const window = cancellationWindow(row.status, row.preferredPickupDate)
  if (window === 'closed') {
    throw new Error('cancel_closed')
  }
  row.status = 'cancelled'
  row.cancellation = window
  stamp(trackingFor(id).events, 'cancelled', new Date().toISOString())
  return copyDetail(row)
}

const CARRIER_ADVANCE: Partial<Record<RequestStatus, RequestStatus>> = {
  confirmed: 'picked_up',
  picked_up: 'in_transit',
  in_transit: 'delivered',
}

/** Next status the assigned carrier may set. Null when no forward step is allowed. */
export function nextCarrierAdvanceStatus(status: RequestStatus): RequestStatus | null {
  return CARRIER_ADVANCE[status] ?? null
}

/**
 * Frontend-only status advance for the assigned carrier.
 * Path: confirmed → picked_up → in_transit → delivered.
 * Pickup requires a non-empty transport document number.
 * Do not call Supabase from here.
 */
export function advancePreviewShipmentStatus(
  id: string,
  options?: { transportDocument?: string },
): CustomerRequestDetail {
  const row = findRequest(id)
  const next = nextCarrierAdvanceStatus(row.status)
  if (!next) {
    throw new Error('invalid_transition')
  }
  const meta = trackingFor(id)
  if (next === 'picked_up') {
    const document = options?.transportDocument?.trim() ?? ''
    if (document === '') {
      throw new Error('transport_document_required')
    }
    meta.transportDocument = document
  }
  row.status = next
  stamp(meta.events, next, new Date().toISOString())
  return copyDetail(row)
}
