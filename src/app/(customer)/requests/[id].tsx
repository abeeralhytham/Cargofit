import { useLocalSearchParams } from 'expo-router'

import { CustomerRequestDetails } from '@/components/customer/CustomerRequestDetails'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function RequestDetailsScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>()
  const id = Array.isArray(rawId) ? rawId[0] : (rawId ?? '')

  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CustomerRequestDetails requestId={id} />
    </Screen>
  )
}
