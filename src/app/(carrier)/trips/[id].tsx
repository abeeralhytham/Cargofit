/**
 * TODO — Trip details and linked offers
 *
 * The route id is trips.id.
 * Show the trip and the offers whose trip_id matches it.
 * When an offer was accepted, link to shipment tracking with the
 * shipment_requests id (not the offer id).
 * Reads go in src/lib/queries/trips.ts and src/lib/queries/offers.ts.
 *
 * States: loading, empty, error, and preview (do not call Supabase).
 */

import { router, useLocalSearchParams } from 'expo-router'
import { Text } from 'react-native'

import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { en } from '@/lib/i18n/en'
import { text } from '@/theme/typography'

export default function TripDetailsScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>()
  const id = Array.isArray(rawId) ? rawId[0] : (rawId ?? '')

  return (
    <Screen edges={['bottom']}>
      <Text style={text.title}>{en.carrier.tripDetailsTitle}</Text>
      <Text style={text.caption}>{en.common.sampleId} {id}</Text>
      <EmptyState title={en.common.comingSoon} message={en.carrier.tripDetailsHint} />
      <Button
        label={en.common.openSampleShipment}
        onPress={() =>
          router.push({
            pathname: '/(carrier)/shipments/[id]',
            params: { id: 'sample' },
          })
        }
      />
    </Screen>
  )
}
