import { validateNewPackage, type NewPackageInput, type ShipmentPackage } from '@/lib/queries/packages'
import {
  cancellationWindow,
  validateRequestEdits,
  type CustomerRequestDetail,
  type CustomerRequestSummary,
  type RequestEdits,
} from '@/lib/queries/requests'

/**
 * In-memory shipment requests for preview mode only.
 * These are not database rows. Do not send them to Supabase.
 * Mutations update this session store so the list and the details stay in sync.
 */

type PreviewRequest = CustomerRequestDetail

const previewRequests: PreviewRequest[] = [
  {
    id: 'CF-104900',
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
  return copyDetail(row)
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
  return copyDetail(row)
}
