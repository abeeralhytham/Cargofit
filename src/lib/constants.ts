import { en } from '@/lib/i18n/en'
import { colors } from '@/theme/colors'

/**
 * Label and color for every enum in the schema.
 * user_role, account_status, trip_status, request_status, offer_status, dimension_source.
 */

type StatusMeta = { label: string; color: string }

export const requestStatus = {
  open: { label: en.status.request.open, color: colors.info },
  offered: { label: en.status.request.offered, color: colors.warning },
  confirmed: { label: en.status.request.confirmed, color: colors.accent },
  picked_up: { label: en.status.request.picked_up, color: colors.teal },
  in_transit: { label: en.status.request.in_transit, color: colors.purple },
  delivered: { label: en.status.request.delivered, color: colors.success },
  cancelled: { label: en.status.request.cancelled, color: colors.neutral },
} as const satisfies Record<string, StatusMeta>

export const offerStatus = {
  pending: { label: en.status.offer.pending, color: colors.warning },
  accepted: { label: en.status.offer.accepted, color: colors.success },
  rejected: { label: en.status.offer.rejected, color: colors.danger },
  withdrawn: { label: en.status.offer.withdrawn, color: colors.neutral },
} as const satisfies Record<string, StatusMeta>

export const tripStatus = {
  active: { label: en.status.trip.active, color: colors.success },
  completed: { label: en.status.trip.completed, color: colors.info },
  cancelled: { label: en.status.trip.cancelled, color: colors.neutral },
} as const satisfies Record<string, StatusMeta>

export const accountStatus = {
  active: { label: en.status.account.active, color: colors.success },
  suspended: { label: en.status.account.suspended, color: colors.danger },
} as const satisfies Record<string, StatusMeta>

export const userRole = {
  customer: { label: en.status.role.customer, color: colors.info },
  carrier: { label: en.status.role.carrier, color: colors.teal },
  admin: { label: en.status.role.admin, color: colors.neutral },
} as const satisfies Record<string, StatusMeta>

export const dimensionSource = {
  manual: { label: en.status.dimension.manual, color: colors.neutral },
  estimated: { label: en.status.dimension.estimated, color: colors.purple },
} as const satisfies Record<string, StatusMeta>

const tables = {
  request: requestStatus,
  offer: offerStatus,
  trip: tripStatus,
  account: accountStatus,
  role: userRole,
  dimension: dimensionSource,
} as const

export type StatusKind = keyof typeof tables

export function statusMeta(kind: StatusKind, value: string): StatusMeta {
  const table: Record<string, StatusMeta> = tables[kind]
  return table[value] ?? { label: value, color: colors.neutral }
}
