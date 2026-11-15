import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { EmptyState } from '@/components/ui/EmptyState'
import { formatDimensions, formatWeight } from '@/lib/format'
import { listPreviewVehicles, type PreviewVehicle } from '@/lib/preview-vehicles'
import { listCarrierVehicles } from '@/lib/queries/vehicles'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

let pendingVehicleNotice = false

export function queueVehicleSavedNotice() {
  pendingVehicleNotice = true
}

function takeVehicleSavedNotice() {
  const pending = pendingVehicleNotice
  pendingVehicleNotice = false
  return pending
}

export function CarrierVehicles() {
  const { isPreview, profile } = useAuth()
  const carrierId = profile?.id
  const previewMode = isPreview || carrierId === 'preview' || !isSupabaseConfigured
  const [rows, setRows] = useState<PreviewVehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(() => {
      let active = true
      setLoading(true)
      setError(null)

      async function run() {
        try {
          const next = previewMode ? listPreviewVehicles() : await listCarrierVehicles(carrierId ?? '')
          if (!active) {
            return
          }
          setRows(next)
          setNotice(takeVehicleSavedNotice() ? t('carrier.vehicleSaved') : null)
        } catch {
          if (!active) {
            return
          }
          setRows([])
          setNotice(null)
          setError(t('carrier.vehiclesErrorMessage'))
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
            <Text style={styles.meta}>{t('carrier.vehiclesLoading')}</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <EmptyState title={t('carrier.vehiclesErrorTitle')} message={error} />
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
            <EmptyState title={t('carrier.vehiclesEmptyTitle')} message={t('carrier.vehiclesEmptyMessage')} />
          </View>
        ) : (
          rows.map((vehicle) => (
            <View key={vehicle.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.mark}>
                  <SymbolView
                    name={{ ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' }}
                    tintColor={colors.petrol}
                    size={18}
                  />
                </View>
                <View style={styles.copy}>
                  <Text style={styles.title}>{vehicle.vehicleType}</Text>
                  <Text style={styles.meta}>{vehicle.plateNumber}</Text>
                </View>
              </View>
              <Text style={styles.meta}>
                {t('carrier.cargoLabel')}:{' '}
                {formatDimensions(vehicle.cargoLengthCm, vehicle.cargoWidthCm, vehicle.cargoHeightCm)}
              </Text>
              <Text style={styles.meta}>
                {t('carrier.payloadLabel')}: {formatWeight(vehicle.maxPayloadKg)}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('carrier.addVehicle')}
        onPress={() => router.push('/carrier/add-vehicle')}
        style={({ pressed }) => [styles.addButton, pressed ? styles.pressed : null]}
      >
        <Text style={styles.addLabel}>{t('carrier.addVehicle')}</Text>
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
