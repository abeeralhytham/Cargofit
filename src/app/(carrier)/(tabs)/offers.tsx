/**
 * TODO (UC-12) — My offers
 *
 * List this carrier's offers (RLS: carrier_id = auth.uid()).
 * Submit with an insert, not an RPC. Columns: request_id, carrier_id,
 * trip_id, price_sar, proposed_pickup_at.
 * on_offer_created rejects a request that is no longer open or offered,
 * a trip that is missing or not active, a request that does not fit, and
 * a proposed_pickup_at in the past. It moves an open request to 'offered'.
 *
 * Index one_pending_offer_per_carrier: one pending offer per carrier per
 * request. Another carrier may still have their own pending offer.
 * While pending, update only price_sar and proposed_pickup_at.
 * Withdraw with supabase.rpc('withdraw_offer', { p_offer }).
 * Do not write offers.status from the client.
 * A carrier with carrier_verified false in auth metadata cannot send offers.
 *
 * States: loading, empty, error, and preview (do not call Supabase).
 * Pull-to-refresh on the list. See src/lib/queries/offers.ts.
 */

import { Text } from 'react-native'

import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { en } from '@/lib/i18n/en'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { text } from '@/theme/typography'

export default function OffersScreen() {
  const { profile } = useAuth()
  const locked = profile?.role === 'carrier' && !profile.carrierVerified

  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <Text style={text.title}>{en.carrier.offersTitle}</Text>
      <EmptyState
        title={locked ? en.carrier.offersLockedTitle : en.common.comingSoon}
        message={locked ? en.carrier.offersLockedMessage : en.carrier.offersHint}
      />
    </Screen>
  )
}
