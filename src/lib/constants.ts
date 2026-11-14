import { t } from '@/lib/i18n'
import { colors } from '@/theme/colors'

/**
 * Color for every enum in the schema.
 * Labels come from the active locale. Values stay the stored database codes.
 */

type StatusMeta = { label: string; color: string }

export const requestStatus = {
  open: colors.info,
  offered: colors.warning,
  confirmed: colors.accent,
  picked_up: colors.teal,
  in_transit: colors.purple,
  delivered: colors.success,
  cancelled: colors.neutral,
} as const

export const offerStatus = {
  pending: colors.warning,
  accepted: colors.success,
  rejected: colors.danger,
  withdrawn: colors.neutral,
} as const

export const tripStatus = {
  upcoming: colors.info,
  active: colors.success,
  completed: colors.accent,
  cancelled: colors.neutral,
} as const

export const accountStatus = {
  active: colors.success,
  suspended: colors.danger,
} as const

export const userRole = {
  customer: colors.info,
  carrier: colors.teal,
  admin: colors.neutral,
} as const

export const dimensionSource = {
  manual: colors.neutral,
  estimated: colors.purple,
} as const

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
  const color = (tables[kind] as Record<string, string>)[value] ?? colors.neutral
  const key = `status.${kind}.${value}`
  const label = t(key, { defaultValue: value })
  return { label: label === key ? value : label, color }
}
