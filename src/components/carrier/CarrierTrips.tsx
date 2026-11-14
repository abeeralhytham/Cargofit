import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useCallback, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateTime, formatVolume, formatWeight } from '@/lib/format'
import {
  listPreviewTrips,
  tripDisplayStatus,
  tripVehicleLabel,
  type PreviewTrip,
} from '@/lib/preview-trips'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

function openTrip(id: string) {
  router.push({ pathname: '/(carrier)/trips/[id]', params: { id } })
}

export function CarrierTrips() {
  const [rows, setRows] = useState<PreviewTrip[]>([])

  useFocusEffect(
    useCallback(() => {
      setRows(listPreviewTrips())
    }, []),
  )

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {rows.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState title={t('carrier.tripsEmptyTitle')} message={t('carrier.tripsEmptyMessage')} />
          </View>
        ) : (
          rows.map((trip) => {
            const display = tripDisplayStatus(trip)
            return (
              <Pressable
                key={trip.id}
                accessibilityRole="button"
                accessibilityLabel={`${trip.originCity} to ${trip.destinationCity}`}
                onPress={() => openTrip(trip.id)}
                style={styles.card}
              >
                <View style={styles.cardTop}>
                  <View style={styles.mark}>
                    <SymbolView
                      name={{ ios: 'map.fill', android: 'map', web: 'map' }}
                      tintColor={colors.petrol}
                      size={18}
                    />
                  </View>
                  <View style={styles.copy}>
                    <Text style={styles.title}>
                      {trip.originCity} {t('customer.routeArrow')} {trip.destinationCity}
                    </Text>
                    <Text style={styles.meta}>{tripVehicleLabel(trip)}</Text>
                  </View>
                  <StatusBadge kind="trip" value={display} />
                </View>
                <Text style={styles.meta}>
                  {t('carrier.departureAt')}: {formatDateTime(trip.departureAt)}
                </Text>
                <Text style={styles.meta}>
                  {t('carrier.arrivalAt')}: {formatDateTime(trip.arrivalAt)}
                </Text>
                <Text style={styles.meta}>
                  {t('carrier.remainingWeight')}: {formatWeight(trip.availableWeightKg)} ·{' '}
                  {t('carrier.remainingVolume')}: {formatVolume(trip.availableVolumeM3)}
                </Text>
              </Pressable>
            )
          })
        )}
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('carrier.createTrip')}
        onPress={() => router.push('/(carrier)/add-trip')}
        style={({ pressed }) => [styles.addButton, pressed ? styles.pressed : null]}
      >
        <Text style={styles.addLabel}>{t('carrier.createTrip')}</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: spacing.md,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    color: '#5E7A80',
    fontSize: 13,
  },
  addButton: {
    minHeight: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  addLabel: {
    color: colors.ice,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.88,
  },
})
