/**
 * TODO (UC-09) — My trips
 *
 * List this carrier's trips. Create one with vehicle_id (a vehicle they own),
 * origin_city, destination_city, departure_date, arrival_date,
 * available_weight_kg, and available_volume_m3. carrier_id is auth.uid().
 * status defaults to 'active'. There is no create RPC.
 *
 * validate_trip rejects a vehicle that is not theirs, a weight above
 * max_payload_kg, a volume above the cargo space (L × W × H / 1_000_000),
 * and a departure date in the past on insert. origin_city must differ from
 * destination_city, and arrival_date must be on or after departure_date.
 *
 * trip_status is active, completed, or cancelled. The schema does not lock
 * trips.status behind an RPC, so completing or cancelling a trip is a direct
 * update. See src/lib/queries/trips.ts.
 *
 * States: loading, empty, error, and preview (do not call Supabase).
 * Pull-to-refresh on the list.
 */

import { router } from 'expo-router'
import { Text } from 'react-native'

import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { en } from '@/lib/i18n/en'
import { text } from '@/theme/typography'

export default function MyTripsScreen() {
  return (
    <Screen>
      <Text style={text.title}>{en.carrier.tripsTitle}</Text>
      <EmptyState title={en.common.comingSoon} message={en.carrier.tripsHint} />
      <Button
        label={en.common.openSample}
        onPress={() =>
          router.push({
            pathname: '/(carrier)/trips/[id]',
            params: { id: 'sample' },
          })
        }
      />
    </Screen>
  )
}
