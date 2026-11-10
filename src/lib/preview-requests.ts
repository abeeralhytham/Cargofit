import type { CustomerRequestSummary } from '@/lib/queries/requests'

/**
 * In-memory shipment requests for preview mode only.
 * These are not database rows. Do not send them to Supabase.
 */
const PREVIEW_CUSTOMER_REQUESTS: CustomerRequestSummary[] = [
  {
    id: 'CF-104900',
    pickupCity: 'Riyadh',
    destinationCity: 'Khobar',
    preferredPickupDate: '2026-11-12',
    status: 'open',
    offersCount: 0,
  },
  {
    id: 'CF-104821',
    pickupCity: 'Diriyah, Riyadh',
    destinationCity: 'Al Hamra, Jeddah',
    preferredPickupDate: '2026-10-19',
    status: 'offered',
    offersCount: 3,
  },
  {
    id: 'CF-104744',
    pickupCity: 'Jeddah',
    destinationCity: 'Riyadh',
    preferredPickupDate: '2026-10-16',
    status: 'confirmed',
    offersCount: 1,
  },
  {
    id: 'CF-104510',
    pickupCity: 'Dammam',
    destinationCity: 'Riyadh',
    preferredPickupDate: '2026-10-14',
    status: 'picked_up',
    offersCount: 1,
  },
  {
    id: 'CF-104655',
    pickupCity: 'Riyadh',
    destinationCity: 'Dammam',
    preferredPickupDate: '2026-10-13',
    status: 'in_transit',
    offersCount: 1,
  },
  {
    id: 'CF-104102',
    pickupCity: 'Riyadh',
    destinationCity: 'Madinah',
    preferredPickupDate: '2026-10-04',
    status: 'delivered',
    offersCount: 2,
  },
  {
    id: 'CF-104330',
    pickupCity: 'Riyadh',
    destinationCity: 'Abha',
    preferredPickupDate: '2026-09-28',
    status: 'cancelled',
    offersCount: 0,
  },
]

export function getPreviewCustomerRequests(): CustomerRequestSummary[] {
  return PREVIEW_CUSTOMER_REQUESTS.map((request) => ({ ...request }))
}
