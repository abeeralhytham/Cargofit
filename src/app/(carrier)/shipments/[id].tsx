/**
 * Carrier shipment details (UC-07, UC-13) — frontend preview.
 * Route id is shipment_requests.id. Status advances use local mock state only.
 * Backend path later: supabase.rpc('advance_shipment_status', { p_request }).
 */

import { useLocalSearchParams } from 'expo-router'

import { CarrierShipmentDetails } from '@/components/carrier/CarrierShipmentDetails'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function ShipmentScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>()
  const id = Array.isArray(rawId) ? rawId[0] : (rawId ?? '')

  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierShipmentDetails shipmentId={id} />
    </Screen>
  )
}
