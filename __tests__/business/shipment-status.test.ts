import { colors } from '@/theme/colors'
import type { RequestStatus } from '@/lib/queries/requests'
import type { StatusEvent } from '@/lib/queries/status'

type StatusModule = typeof import('@/lib/queries/status')
type ConstantsModule = typeof import('@/lib/constants')
type PreviewRequestsModule = typeof import('@/lib/preview-requests')
type CarrierShipmentsModule = typeof import('@/lib/preview-carrier-shipments')

/** 2026-11-24 12:00 Asia/Riyadh — keeps status stamps deterministic. */
const FROZEN_NOW = new Date('2026-11-24T09:00:00.000Z')

const REQUEST_STATUSES: RequestStatus[] = [
  'open',
  'offered',
  'confirmed',
  'picked_up',
  'in_transit',
  'delivered',
  'cancelled',
]

function loadStatus(): { status: StatusModule; constants: ConstantsModule } {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const status = require('@/lib/queries/status') as StatusModule
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const constants = require('@/lib/constants') as ConstantsModule
  return { status, constants }
}

function loadPreview(): { requests: PreviewRequestsModule; shipments: CarrierShipmentsModule } {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const shipments = require('@/lib/preview-carrier-shipments') as CarrierShipmentsModule
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const requests = require('@/lib/preview-requests') as PreviewRequestsModule
  return { requests, shipments }
}

describe('Shipment Status', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: FROZEN_NOW })
  })

  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
    jest.clearAllMocks()
  })

  describe('statusMeta', () => {
    it('UT-M78: returns the stored color and English label, and falls back for an unknown value', () => {
      const { statusMeta } = loadStatus().constants

      expect(statusMeta('request', 'open')).toEqual({ label: 'Open', color: colors.info })
      expect(statusMeta('request', 'offered')).toEqual({ label: 'Offered', color: colors.warning })
      expect(statusMeta('request', 'confirmed')).toEqual({ label: 'Confirmed', color: colors.accent })
      expect(statusMeta('request', 'picked_up')).toEqual({ label: 'Picked up', color: colors.teal })
      expect(statusMeta('request', 'in_transit')).toEqual({ label: 'In transit', color: colors.purple })
      expect(statusMeta('request', 'delivered')).toEqual({ label: 'Delivered', color: colors.success })
      expect(statusMeta('request', 'cancelled')).toEqual({ label: 'Cancelled', color: colors.neutral })
      expect(statusMeta('offer', 'pending')).toEqual({ label: 'Pending', color: colors.warning })
      expect(statusMeta('trip', 'active')).toEqual({ label: 'Active', color: colors.success })
      expect(statusMeta('account', 'suspended')).toEqual({ label: 'Suspended', color: colors.danger })
      expect(statusMeta('role', 'carrier')).toEqual({ label: 'Carrier', color: colors.teal })
      expect(statusMeta('dimension', 'estimated')).toEqual({ label: 'Estimated', color: colors.purple })
      expect(statusMeta('request', 'nope')).toEqual({ label: 'nope', color: colors.neutral })
    })
  })

  describe('buildShipmentTimeline', () => {
    it('UT-M79: marks the active step current, hides dates on upcoming steps, and keeps delivered current', () => {
      const { buildShipmentTimeline } = loadStatus().status
      const createdAt = '2026-10-12T09:00:00+03:00'
      const events: StatusEvent[] = [
        { status: 'offered', at: '2026-10-12T14:00:00+03:00' },
        { status: 'confirmed', at: '2026-10-12T18:30:00+03:00' },
        { status: 'picked_up', at: '2026-10-13T16:00:00+03:00' },
        { status: 'in_transit', at: '2026-10-13T18:10:00+03:00' },
        { status: 'delivered', at: '2026-10-14T12:00:00+03:00' },
      ]

      const moving = buildShipmentTimeline('in_transit', createdAt, events)
      expect(moving.map((step) => step.key)).toEqual([
        'created',
        'offered',
        'confirmed',
        'picked_up',
        'in_transit',
        'delivered',
      ])
      expect(moving.map((step) => step.state)).toEqual([
        'done',
        'done',
        'done',
        'done',
        'current',
        'upcoming',
      ])
      expect(moving[0]).toMatchObject({ label: 'Created', at: createdAt })
      expect(moving[4]).toMatchObject({ at: '2026-10-13T18:10:00+03:00' })
      expect(moving[5]).toMatchObject({ state: 'upcoming', at: null })

      const finished = buildShipmentTimeline('delivered', createdAt, events)
      expect(finished.map((step) => step.state)).toEqual(['done', 'done', 'done', 'done', 'done', 'current'])
      expect(finished[5]).toMatchObject({ at: '2026-10-14T12:00:00+03:00' })

      const early = buildShipmentTimeline('open', createdAt, events)
      expect(early[0]).toMatchObject({ state: 'current', at: createdAt })
      expect(early.slice(1).every((step) => step.state === 'upcoming' && step.at === null)).toBe(true)
    })

    it('UT-M80: shows created plus cancelled when nothing was reached, and keeps reached steps after pickup', () => {
      const { buildShipmentTimeline } = loadStatus().status
      const createdAt = '2026-09-27T10:00:00+03:00'

      const onlyCancelled = buildShipmentTimeline('cancelled', createdAt, [
        { status: 'cancelled', at: '2026-09-27T19:00:00+03:00' },
      ])
      expect(onlyCancelled.map((step) => [step.key, step.state, step.at])).toEqual([
        ['created', 'done', createdAt],
        ['cancelled', 'cancelled', '2026-09-27T19:00:00+03:00'],
      ])
      expect(onlyCancelled[1]?.label).toBe('Cancelled')

      const afterPickup = buildShipmentTimeline('cancelled', createdAt, [
        { status: 'offered', at: '2026-09-27T11:00:00+03:00' },
        { status: 'confirmed', at: '2026-09-27T12:00:00+03:00' },
        { status: 'picked_up', at: '2026-09-27T13:00:00+03:00' },
        { status: 'cancelled', at: '2026-09-27T19:00:00+03:00' },
      ])
      expect(afterPickup.map((step) => step.key)).toEqual([
        'created',
        'offered',
        'confirmed',
        'picked_up',
        'cancelled',
      ])
      expect(afterPickup.slice(0, 4).every((step) => step.state === 'done')).toBe(true)
      expect(afterPickup[0]?.at).toBe(createdAt)
      expect(afterPickup[3]?.at).toBe('2026-09-27T13:00:00+03:00')
      expect(afterPickup[4]).toMatchObject({ state: 'cancelled', at: '2026-09-27T19:00:00+03:00' })
    })
  })

  describe('nextCarrierAdvanceStatus', () => {
    it('UT-M81: advances only confirmed, picked up, and in transit', () => {
      const { nextCarrierAdvanceStatus } = loadPreview().requests

      expect(nextCarrierAdvanceStatus('confirmed')).toBe('picked_up')
      expect(nextCarrierAdvanceStatus('picked_up')).toBe('in_transit')
      expect(nextCarrierAdvanceStatus('in_transit')).toBe('delivered')
      expect(nextCarrierAdvanceStatus('open')).toBeNull()
      expect(nextCarrierAdvanceStatus('offered')).toBeNull()
      expect(nextCarrierAdvanceStatus('delivered')).toBeNull()
      expect(nextCarrierAdvanceStatus('cancelled')).toBeNull()
    })
  })

  describe('nextShipmentStatus', () => {
    it('UT-M82: matches the carrier advance result for every request status', () => {
      const { requests, shipments } = loadPreview()

      for (const status of REQUEST_STATUSES) {
        expect(shipments.nextShipmentStatus(status)).toBe(requests.nextCarrierAdvanceStatus(status))
      }
    })
  })

  describe('advancePreviewShipmentStatus', () => {
    it('UT-M83: stores a trimmed transport document on pickup and advances a later step without one', () => {
      const { advancePreviewShipmentStatus, getPreviewRequestDetail, getPreviewShipmentTracking } = loadPreview().requests

      const pickedUp = advancePreviewShipmentStatus('CF-104744', { transportDocument: '  TD-744  ' })

      expect(pickedUp.status).toBe('picked_up')
      expect(getPreviewRequestDetail('CF-104744')?.status).toBe('picked_up')
      expect(getPreviewShipmentTracking('CF-104744')).toMatchObject({
        transportDocument: 'TD-744',
      })
      expect(getPreviewShipmentTracking('CF-104744')?.events).toContainEqual({
        status: 'picked_up',
        at: FROZEN_NOW.toISOString(),
      })

      const moving = advancePreviewShipmentStatus('CF-104510')
      expect(moving.status).toBe('in_transit')
      expect(getPreviewShipmentTracking('CF-104510')?.transportDocument).toBe('TD-510482')
      expect(getPreviewShipmentTracking('CF-104510')?.events).toContainEqual({
        status: 'in_transit',
        at: FROZEN_NOW.toISOString(),
      })
    })

    it('UT-M84: rejects a blank document, closed transitions, and an unknown id without changing status', () => {
      const { advancePreviewShipmentStatus, getPreviewRequestDetail } = loadPreview().requests

      expect(() => advancePreviewShipmentStatus('CF-104744', { transportDocument: '' })).toThrow(
        'transport_document_required',
      )
      expect(() => advancePreviewShipmentStatus('CF-104744', { transportDocument: '   ' })).toThrow(
        'transport_document_required',
      )
      expect(getPreviewRequestDetail('CF-104744')?.status).toBe('confirmed')

      expect(() => advancePreviewShipmentStatus('CF-104102')).toThrow('invalid_transition')
      expect(getPreviewRequestDetail('CF-104102')?.status).toBe('delivered')
      expect(() => advancePreviewShipmentStatus('CF-104900')).toThrow('invalid_transition')
      expect(getPreviewRequestDetail('CF-104900')?.status).toBe('open')
      expect(() => advancePreviewShipmentStatus('CF-missing')).toThrow('not_found')
    })
  })

  describe('advanceCarrierShipment', () => {
    it('UT-M85: delivers an in-transit carrier shipment and rejects an unknown id', () => {
      const { advanceCarrierShipment } = loadPreview().shipments

      const delivered = advanceCarrierShipment('CF-104655')

      expect(delivered).toMatchObject({
        shipment_id: 'CF-104655',
        status: 'delivered',
        transport_document_number: 'TD-655219',
        trip_id: 'tr-2001',
      })
      expect(delivered.status_history).toContainEqual({
        status: 'delivered',
        at: FROZEN_NOW.toISOString(),
      })
      expect(() => advanceCarrierShipment('CF-missing')).toThrow('not_found')
    })
  })

  describe('listActiveCarrierShipments', () => {
    it('UT-M86: returns confirmed, picked up, and in transit shipments only', () => {
      const { listActiveCarrierShipments } = loadPreview().shipments
      const rows = listActiveCarrierShipments()

      expect(rows.map((row) => row.shipment_id)).toEqual(['CF-104744', 'CF-104510', 'CF-104655'])
      expect(rows.map((row) => row.status)).toEqual(['confirmed', 'picked_up', 'in_transit'])
      expect(rows.map((row) => row.shipment_id)).not.toContain('CF-104102')
    })
  })

  describe('listCarrierShipmentsForTrip', () => {
    it('UT-M87: returns the seeded trip shipments and an empty list for an unknown trip', () => {
      const { listCarrierShipmentsForTrip } = loadPreview().shipments

      expect(listCarrierShipmentsForTrip('tr-2001').map((row) => row.shipment_id)).toEqual([
        'CF-104744',
        'CF-104510',
        'CF-104655',
        'CF-104102',
      ])
      expect(listCarrierShipmentsForTrip('tr-missing')).toEqual([])
    })
  })
})
