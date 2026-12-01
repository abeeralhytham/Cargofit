import { t } from '@/lib/i18n'
import { router, useFocusEffect, type Href } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useCallback, useRef, useState, type ComponentProps } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'

import { RouteMap } from '@/components/shared/RouteMap'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDate, formatDistanceKm, formatShipmentRef, formatVolume, formatWeight } from '@/lib/format'
import { getPreviewCompatibleDetail } from '@/lib/preview-compatible'
import type { ShipmentPackage } from '@/lib/queries/packages'
import { canSendOffer } from '@/lib/carrier-verification'
import { extraDistanceKm, getCompatibleRequestDetail, type CompatibleRequestDetail } from '@/lib/queries/trips'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type LoadMode = 'initial' | 'pull' | 'focus'

function packageVolume(item: ShipmentPackage): number {
  return (item.lengthCm * item.widthCm * item.heightCm * item.quantity) / 1_000_000
}

export function CarrierRequestDetails({ requestId, tripId }: { requestId: string; tripId: string }) {
  const { session, isPreview, profile } = useAuth()
  const carrierId = profile?.id
  const previewMode = session === null && (isPreview || carrierId === 'preview' || !isSupabaseConfigured)
  const canSubmitOffer = canSendOffer(profile)
  const [detail, setDetail] = useState<CompatibleRequestDetail | null>(null)
  const [missing, setMissing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  const load = useCallback(
    async (mode: LoadMode) => {
      if (requestId.trim() === '' || tripId.trim() === '') {
        setDetail(null)
        setMissing(true)
        setLoading(false)
        return
      }
      if (mode === 'pull') {
        setRefreshing(true)
      } else if (mode === 'initial') {
        setLoading(true)
      }
      try {
        const next = previewMode
          ? getPreviewCompatibleDetail(tripId, requestId)
          : await getCompatibleRequestDetail(carrierId ?? '', tripId, requestId)
        setDetail(next)
        setMissing(next === null)
        setError(null)
      } catch (err) {
        const message = err instanceof Error && err.message.trim() !== '' ? err.message : t('customer.requestsErrorMessage')
        setError(message)
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [carrierId, previewMode, requestId, tripId],
  )

  useFocusEffect(
    useCallback(() => {
      const mode = started.current ? 'focus' : 'initial'
      started.current = true
      void load(mode)
    }, [load]),
  )

  if (loading && detail === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.petrol} />
        <Text style={styles.loadingLabel}>{t('carrier.browseLoading')}</Text>
      </View>
    )
  }

  if (error && detail === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.browseErrorTitle')} message={error} />
        <Pressable accessibilityRole="button" onPress={() => void load('initial')} style={styles.retryButton}>
          <Text style={styles.retryLabel}>{t('customer.retry')}</Text>
        </Pressable>
      </View>
    )
  }

  if (missing || detail === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.requestNotFoundTitle')} message={t('carrier.requestNotFoundMessage')} />
      </View>
    )
  }

  const lines = detail.packages
  const lineTotals =
    lines === null
      ? null
      : lines.reduce(
          (totals, item) => ({
            weightKg: totals.weightKg + item.weightKg * item.quantity,
            volumeM3: totals.volumeM3 + packageVolume(item),
          }),
          { weightKg: 0, volumeM3: 0 },
        )
  const submitted = detail.offerSent
  const deliveryDate = shownDeliveryDate(detail.preferredPickupDate, detail.trip?.arrivalAt)

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void load('pull')}
          tintColor={colors.petrol}
          colors={[colors.petrol]}
        />
      }
    >
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={[styles.statusPill, submitted ? styles.statusSubmitted : styles.statusCompatible]}>
            <Text style={[styles.statusLabel, submitted ? styles.statusSubmittedLabel : styles.statusCompatibleLabel]}>
              {submitted ? t('carrier.browseOfferSubmitted') : t('carrier.browseCompatible')}
            </Text>
          </View>
          <Text style={styles.requestId}>
            {t('carrier.browseRequestLabel')} {formatShipmentRef(detail.refNo) || t('common.emptyValue')}
          </Text>
        </View>

        <Text style={styles.section}>{t('carrier.browseShipmentRoute')}</Text>
        <View>
          <View style={styles.stopRow}>
            <View style={styles.rail}>
              <View style={styles.pickupDot} />
              <View style={styles.connector} />
            </View>
            <View style={styles.stop}>
              <Text style={styles.caption}>{t('carrier.browsePickupLocation')}</Text>
              <Text style={styles.place}>{placeName(detail.pickupCity)}</Text>
              <Text style={styles.date}>{formatDate(detail.preferredPickupDate)}</Text>
            </View>
          </View>
          <View style={styles.stopRow}>
            <View style={styles.rail}>
              <SymbolView
                name={{ ios: 'mappin', android: 'location_on', web: 'location_on' }}
                tintColor={routeGreen}
                size={18}
              />
            </View>
            <View style={styles.stopLast}>
              <Text style={styles.caption}>{t('carrier.browseDeliveryLocation')}</Text>
              <Text style={styles.place}>{placeName(detail.destinationCity)}</Text>
              {deliveryDate.trim() !== '' ? <Text style={styles.date}>{formatDate(deliveryDate)}</Text> : null}
            </View>
          </View>
        </View>
      </View>

      <RouteMap pickupCity={detail.pickupCity} destinationCity={detail.destinationCity} />

      <View style={styles.card}>
        <Text style={styles.section}>{t('carrier.browseParcelDetails')}</Text>
        <View style={styles.grid}>
          <Metric
            icon={{ ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' }}
            label={t('carrier.browseParcelType')}
            value={parcelType(lines)}
          />
          <Metric
            icon={{ ios: 'scalemass', android: 'scale', web: 'scale' }}
            label={t('customer.weightLabel')}
            value={formatWeight(lineTotals?.weightKg ?? detail.totalWeightKg)}
          />
          <Metric
            icon={{ ios: 'cube.fill', android: 'view_in_ar', web: 'view_in_ar' }}
            label={t('customer.volumeLabel')}
            value={formatVolume(lineTotals?.volumeM3 ?? detail.totalVolumeM3)}
          />
          <Metric
            icon={{ ios: 'square.stack.3d.up.fill', android: 'stacks', web: 'stacks' }}
            label={t('customer.quantityLabel')}
            value={packageLabel(detail.packageCount)}
          />
        </View>
        {lines === null ? <Text style={styles.meta}>{t('carrier.browsePackagesMissing')}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{t('carrier.browseTripCompatibility')}</Text>
        <DistanceRow label={t('carrier.browseExtraPickup')} value={formatDistanceKm(detail.pickupDeadheadKm)} />
        <DistanceRow label={t('carrier.browseExtraDelivery')} value={formatDistanceKm(detail.destinationDeadheadKm)} />
        <View style={styles.divider} />
        <DistanceRow label={t('carrier.browseTotalExtra')} value={formatDistanceKm(extraDistanceKm(detail))} emphasis />
      </View>

      {!submitted && tripId.trim() !== '' ? (
        canSubmitOffer ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/carrier/submit-offer',
                params: { requestId: detail.requestId, tripId },
              } as Href)
            }
            style={styles.submitButton}
          >
            <Text style={styles.submitLabel}>{t('carrier.submitOfferTitle')}</Text>
          </Pressable>
        ) : (
          <View style={styles.lockedCard}>
            <Text style={styles.lockedTitle}>{t('carrier.submitOfferLocked')}</Text>
            <Text style={styles.lockedBody}>{t('carrier.offersLockedMessage')}</Text>
          </View>
        )
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </ScrollView>
  )
}

const routeGreen = '#129A63'

function shownDeliveryDate(preferredPickupDate: string, arrivalAt: string | undefined) {
  if (arrivalAt === undefined || arrivalAt.trim() === '') {
    return ''
  }
  const pickup = new Date(preferredPickupDate)
  const arrival = new Date(arrivalAt)
  if (Number.isNaN(pickup.getTime()) || Number.isNaN(arrival.getTime()) || arrival.getTime() < pickup.getTime()) {
    return ''
  }
  return arrivalAt
}

function placeName(city: string) {
  const name = city.trim()
  return name === '' ? t('common.emptyValue') : `${name}, ${t('carrier.browseCountry')}`
}

function parcelType(lines: ShipmentPackage[] | null) {
  if (lines === null) {
    return t('common.emptyValue')
  }
  const names = [...new Set(lines.map((item) => item.description.trim()).filter((name) => name !== ''))]
  return names.length === 0 ? t('common.emptyValue') : names.join(', ')
}

function packageLabel(count: number) {
  const amount = Math.round(count)
  return `${amount} ${amount === 1 ? t('customer.packageOne') : t('customer.packageMany')}`
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: ComponentProps<typeof SymbolView>['name']
  label: string
  value: string
}) {
  return (
    <View style={styles.metric}>
      <View style={styles.metricLabelRow}>
        <SymbolView name={icon} tintColor={routeGreen} size={16} />
        <Text style={styles.caption}>{label}</Text>
      </View>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  )
}

function DistanceRow({ label, value, emphasis = false }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <View style={styles.distanceRow}>
      <Text style={emphasis ? styles.totalLabel : styles.distanceLabel}>{label}</Text>
      <Text style={emphasis ? styles.totalValue : styles.distanceValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingLabel: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.md,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  statusPill: {
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  statusCompatible: {
    backgroundColor: '#E7F8D8',
  },
  statusSubmitted: {
    backgroundColor: '#E8F1FF',
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusCompatibleLabel: {
    color: colors.success,
  },
  statusSubmittedLabel: {
    color: colors.info,
  },
  requestId: {
    color: '#8AA0A6',
    fontSize: 13,
    fontWeight: '600',
  },
  section: {
    color: colors.petrol,
    fontSize: 18,
    fontWeight: '700',
  },
  stopRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  rail: {
    width: 20,
    alignItems: 'center',
  },
  pickupDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: routeGreen,
    marginTop: 4,
  },
  connector: {
    width: 2,
    flex: 1,
    backgroundColor: '#D7E4E2',
    marginVertical: 4,
  },
  stop: {
    flex: 1,
    gap: 2,
    paddingBottom: spacing.lg,
  },
  stopLast: {
    flex: 1,
    gap: 2,
  },
  caption: {
    color: '#8AA0A6',
    fontSize: 13,
    fontWeight: '600',
  },
  place: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  date: {
    color: '#8AA0A6',
    fontSize: 13,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.lg,
  },
  metric: {
    width: '50%',
    gap: 4,
    paddingRight: spacing.sm,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricValue: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    color: '#5E7A80',
    fontSize: 13,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  distanceLabel: {
    color: '#8AA0A6',
    fontSize: 14,
    fontWeight: '600',
  },
  distanceValue: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#E4EEF0',
  },
  totalLabel: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
  totalValue: {
    color: routeGreen,
    fontSize: 16,
    fontWeight: '700',
  },
  submitButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  submitLabel: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: '700',
  },
  lockedCard: {
    backgroundColor: colors.ice,
    borderRadius: 16,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.lime,
  },
  lockedTitle: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
  lockedBody: {
    color: colors.textMuted,
    fontSize: 13,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  retryButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  retryLabel: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: '700',
  },
})
