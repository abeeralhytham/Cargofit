/**
 * TODO (UC-08) — My vehicles
 *
 * List, create, edit, and delete this carrier's vehicles.
 * There is no vehicle RPC. RLS lets a carrier manage their own rows.
 * Fields: vehicle_type (plain text, not an enum), plate_number (unique),
 * cargo_length_cm, cargo_width_cm, cargo_height_cm, max_payload_kg.
 * Cargo sides and payload must be greater than 0.
 * Reads and writes go in src/lib/queries/vehicles.ts.
 *
 * States: loading, empty, error, and preview (do not call Supabase).
 * Pull-to-refresh on the list.
 */

import { Text } from 'react-native'

import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { en } from '@/lib/i18n/en'
import { text } from '@/theme/typography'

export default function VehiclesScreen() {
  return (
    <Screen>
      <Text style={text.title}>{en.carrier.vehiclesTitle}</Text>
      <EmptyState title={en.common.comingSoon} message={en.carrier.vehiclesHint} />
    </Screen>
  )
}
