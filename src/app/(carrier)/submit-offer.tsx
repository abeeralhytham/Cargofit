import { router, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { CarrierSubmitOffer } from '@/components/carrier/CarrierSubmitOffer'
import { EmptyState } from '@/components/ui/EmptyState'
import { Screen } from '@/components/ui/Screen'
import { en } from '@/lib/i18n/en'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

export default function SubmitOfferScreen() {
  const { profile } = useAuth()
  const params = useLocalSearchParams<{ requestId?: string; tripId?: string }>()
  const requestId = Array.isArray(params.requestId) ? params.requestId[0] : (params.requestId ?? '')
  const tripId = Array.isArray(params.tripId) ? params.tripId[0] : (params.tripId ?? '')
  const blocked = profile?.role === 'carrier' && !profile.carrierVerified

  useEffect(() => {
    if (!blocked) {
      return
    }
    router.replace('/(carrier)/(tabs)/offers')
  }, [blocked])

  if (blocked) {
    return (
      <Screen edges={['bottom']} backgroundColor={colors.ice}>
        <View style={styles.center}>
          <EmptyState title={en.carrier.submitOfferLocked} message={en.carrier.offersLockedMessage} />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/(carrier)/(tabs)/browse')}
            style={styles.action}
          >
            <Text style={styles.actionLabel}>{en.carrier.browseTitle}</Text>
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
