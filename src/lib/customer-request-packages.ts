/**
 * Package volume/total helpers for customer request details.
 * Logic matches the former local helpers in CustomerRequestDetails.
 */

import type { ShipmentPackage } from '@/lib/queries/packages'

export function packageVolume(item: ShipmentPackage): number {
  return (item.lengthCm * item.widthCm * item.heightCm * item.quantity) / 1_000_000
}

export function packageTotals(items: ShipmentPackage[]) {
  return items.reduce(
    (totals, item) => ({
      count: totals.count + item.quantity,
      weightKg: totals.weightKg + item.weightKg * item.quantity,
      volumeM3: totals.volumeM3 + packageVolume(item),
    }),
    { count: 0, weightKg: 0, volumeM3: 0 },
  )
}
