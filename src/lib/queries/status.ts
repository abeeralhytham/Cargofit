/**
 * Shipment timeline helpers for the customer Request Details screen.
 * Frontend / preview phase: build the vertical timeline from mock tracking.
 * Do not call Supabase here.
 */

import { t } from '@/lib/i18n'
import type { RequestStatus } from '@/lib/queries/requests'

export type StatusEvent = {
  status: RequestStatus
  at: string
}

export type ShipmentCarrier = {
  name: string
  phone: string
  vehicleType: string
}

export type TimelineStepState = 'done' | 'current' | 'upcoming' | 'cancelled'

export type TimelineStepKey =
  | 'created'
  | 'offered'
  | 'confirmed'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'cancelled'

export type TimelineStep = {
  key: TimelineStepKey
  label: string
  state: TimelineStepState
  at: string | null
}

const FLOW: RequestStatus[] = ['open', 'offered', 'confirmed', 'picked_up', 'in_transit', 'delivered']

function flowIndex(status: RequestStatus): number {
  return FLOW.indexOf(status)
}

function labelFor(status: RequestStatus): string {
  if (status === 'open') {
    return t('customer.created')
  }
  return t(`status.request.${status}`)
}

function eventAt(events: StatusEvent[], status: RequestStatus): string | null {
  const match = events.find((event) => event.status === status)
  return match?.at ?? null
}

/** Vertical timeline for one request. Future steps never get a fake date. */
export function buildShipmentTimeline(
  status: RequestStatus,
  createdAt: string | null,
  events: StatusEvent[],
): TimelineStep[] {
  if (status === 'cancelled') {
    const reached = events
      .map((event) => event.status)
      .filter((value) => value !== 'cancelled' && flowIndex(value) >= 0)
    const lastReached = reached.reduce((max, value) => Math.max(max, flowIndex(value)), 0)
    const steps: TimelineStep[] = FLOW.slice(0, Math.max(lastReached + 1, 1)).map((value) => ({
      key: value === 'open' ? 'created' : (value as TimelineStepKey),
      label: labelFor(value),
      state: 'done' as const,
      at: value === 'open' ? createdAt : eventAt(events, value),
    }))
    steps.push({
      key: 'cancelled',
      label: t('customer.timelineCancelled'),
      state: 'cancelled',
      at: eventAt(events, 'cancelled'),
    })
    return steps
  }

  const current = Math.max(flowIndex(status), 0)
  return FLOW.map((value, index) => {
    const state: TimelineStepState = index < current ? 'done' : index === current ? 'current' : 'upcoming'
    return {
      key: value === 'open' ? 'created' : (value as TimelineStepKey),
      label: labelFor(value),
      state,
      at: state === 'upcoming' ? null : value === 'open' ? createdAt : eventAt(events, value),
    }
  })
}

export function showCarrierDetails(status: RequestStatus): boolean {
  return status === 'confirmed' || status === 'picked_up' || status === 'in_transit' || status === 'delivered'
}

export function showTransportDocument(status: RequestStatus): boolean {
  return status === 'picked_up' || status === 'in_transit' || status === 'delivered'
}
