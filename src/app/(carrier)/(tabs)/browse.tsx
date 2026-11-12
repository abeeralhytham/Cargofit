import { CarrierBrowse } from '@/components/carrier/CarrierBrowse'
import { Screen } from '@/components/ui/Screen'
import { colors } from '@/theme/colors'

export default function BrowseScreen() {
  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <CarrierBrowse />
    </Screen>
  )
}
