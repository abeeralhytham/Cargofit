import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateTime, formatVolume, formatWeight } from '@/lib/format'
import {
  listPreviewTrips,
  tripDisplayStatus,
  tripVehicleLabel,
} from '@/lib/preview-trips'
import { listCarrierTrips, type CarrierTrip } from '@/lib/queries/trips'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type TripRow = {
  id: string
  originCity: string
  destinationCity: string
  vehicleLabel: string
  display: CarrierTrip['displayStatus']
  departureAt: string
  arrivalAt: string
  availableWeightKg: number
  availableVolumeM3: number
}

let pendingTripNotice = false

export function queueTripSavedNotice() {
  pendingTripNotice = true
}

function takeTripSavedNotice() {
  const pending = pendingTripNotice
  pendingTripNotice = false
  return pending
}

function openTrip(id: string) {
  router.push({ pathname: '/carrier/trips/[id]', params: { id } })
}

export function CarrierTrips() {
  const { isPreview, profile } = useAuth()
  const carrierId = profile?.id
  const previewMode = isPreview || carrierId === 'preview' || !isSupabaseConfigured
  const [rows, setRows] = useState<TripRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(() => {
      let active = true
      setLoading(true)
      setError(null)

      async function run() {
        try {
          const next: TripRow[] = previewMode
            ? listPreviewTrips().map((trip) => ({
                id: trip.id,
                originCity: trip.originCity,
                destinationCity: trip.destinationCity,
                vehicleLabel: tripVehicleLabel(trip),
                display: tripDisplayStatus(trip),
                departureAt: trip.departureAt,
                arrivalAt: trip.arrivalAt,
                availableWeightKg: trip.availableWeightKg,
                availableVolumeM3: trip.availableVolumeM3,
              }))
            : (await listCarrierTrips(carrierId ?? '')).map((trip) => ({
                id: trip.id,
                originCity: trip.originCity,
                destinationCity: trip.destinationCity,
                vehicleLabel: trip.vehicleLabel,
                display: trip.displayStatus,
                departureAt: trip.departureAt,
                arrivalAt: trip.arrivalAt,
                availableWeightKg: trip.availableWeightKg,
                availableVolumeM3: trip.availableVolumeM3,
              }))
          if (!active) {
            return
          }
          setRows(next)
          setNotice(takeTripSavedNotice() ? t('carrier.tripSaved') : null)
        } catch {
          if (!active) {
            return
          }
          setRows([])
          setNotice(null)
          setError(t('carrier.tripsErrorMessage'))
        } finally {
          if (active) {
            setLoading(false)
          }
        }
      }

      void run()
      return () => {
        active = false
      }
  }, [carrierId, previewMode])

  useFocusEffect(load)

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator color={colors.petrol} />
            <Text style={styles.meta}>{t('carrier.tripsLoading')}</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <EmptyState title={t('carrier.tripsErrorTitle')} message={error} />
            <Pressable
              accessibilityRole="button"
              onPress={() => void load()}
              style={styles.retry}
            >
              <Text style={styles.retryLabel}>{t('customer.retry')}</Text>
            </Pressable>
          </View>
        ) : rows.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState title={t('carrier.tripsEmptyTitle')} message={t('carrier.tripsEmptyMessage')} />
          </View>
        ) : (
          rows.map((trip) => {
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
                    <Text style={styles.meta}>{trip.vehicleLabel}</Text>
                  </View>
                  <StatusBadge kind="trip" value={trip.display} />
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
        onPress={() => router.push('/carrier/add-trip')}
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
  notice: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '600',
  },
  retry: {
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  retryLabel: {
    color: colors.lime,
    fontSize: 15,
    fontWeight: '700',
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
