import { t } from '@/lib/i18n'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { CarrierSubmitOffer } from '@/components/carrier/CarrierSubmitOffer'
import { canSendOffer } from '@/lib/carrier-verification'
import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

export default function SubmitOfferScreen() {
  const { profile } = useAuth()
  const params = useLocalSearchParams<{ requestId?: string; tripId?: string }>()
  const requestId = Array.isArray(params.requestId) ? params.requestId[0] : (params.requestId ?? '')
  const tripId = Array.isArray(params.tripId) ? params.tripId[0] : (params.tripId ?? '')
  const blocked = !canSendOffer(profile)

  useEffect(() => {
    if (!blocked) {
      return
    }
    router.replace('/carrier/my-offers')
  }, [blocked])

  if (blocked) {
    return (
      <Screen edges={['bottom']} backgroundColor={colors.ice}>
        <View style={styles.center}>
          <EmptyState title={t('carrier.submitOfferLocked')} message={t('carrier.offersLockedMessage')} />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/carrier/browse')}
            style={styles.action}
          >
            <Text style={styles.actionLabel}>{t('carrier.browseTitle')}</Text>
          </Pressable>
        </View>
      </Screen>
    )
  }

  return (
    <Screen edges={['bottom']} backgroundColor={colors.ice}>
      <CarrierSubmitOffer requestId={requestId} tripId={tripId} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
  },
  action: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  actionLabel: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: '700',
  },
})
