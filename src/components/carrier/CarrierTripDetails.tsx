import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { RouteMap } from '@/components/shared/RouteMap'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateTime, formatShipmentRef, formatVolume, formatWeight } from '@/lib/format'
import { listCarrierShipmentsForTrip } from '@/lib/preview-carrier-shipments'
import { listCarrierActiveShipments, type ActiveShipmentRow } from '@/lib/queries/shipments'
import {
  cancelPreviewTrip,
  completePreviewTrip,
  getPreviewTrip,
  tripDisplayStatus,
  tripVehicleLabel,
} from '@/lib/preview-trips'
import { getCarrierTrip, updateCarrierTripStatus, type CarrierTrip } from '@/lib/queries/trips'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type TripView = {
  originCity: string
  destinationCity: string
  vehicleLabel: string
  departureAt: string
  arrivalAt: string
  availableWeightKg: number
  availableVolumeM3: number
  matchingRadiusKm: number | null
  display: CarrierTrip['displayStatus']
  canManage: boolean
}

function previewTripView(tripId: string): TripView | null {
  const trip = getPreviewTrip(tripId)
  if (!trip) {
    return null
  }
  return {
    originCity: trip.originCity,
    destinationCity: trip.destinationCity,
    vehicleLabel: tripVehicleLabel(trip),
    departureAt: trip.departureAt,
    arrivalAt: trip.arrivalAt,
    availableWeightKg: trip.availableWeightKg,
    availableVolumeM3: trip.availableVolumeM3,
    matchingRadiusKm: trip.matchingRadiusKm,
    display: tripDisplayStatus(trip),
    canManage: trip.status === 'active',
  }
}

function carrierTripView(trip: CarrierTrip): TripView {
  return {
    originCity: trip.originCity,
    destinationCity: trip.destinationCity,
    vehicleLabel: trip.vehicleLabel,
    departureAt: trip.departureAt,
    arrivalAt: trip.arrivalAt,
    availableWeightKg: trip.availableWeightKg,
    availableVolumeM3: trip.availableVolumeM3,
    matchingRadiusKm: null,
    display: trip.displayStatus,
    canManage: trip.status === 'active',
  }
}

export function CarrierTripDetails({ tripId }: { tripId: string }) {
  const { isPreview, profile } = useAuth()
  const carrierId = profile?.id ?? ''
  const previewMode = isPreview || carrierId === 'preview' || !isSupabaseConfigured
  const [trip, setTrip] = useState<TripView | null>(null)
  const [shipments, setShipments] = useState<ActiveShipmentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<'complete' | 'cancel' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    setActionError(null)
    try {
      if (previewMode) {
        const next = previewTripView(tripId)
        setTrip(next)
        setShipments(
          next
            ? listCarrierShipmentsForTrip(tripId).map((row) => ({
                shipment_id: row.shipment_id,
                ref_no: row.ref_no,
                pickup_city: row.pickup_city,
                delivery_city: row.delivery_city,
                status: row.status,
                trip_id: row.trip_id ?? tripId,
              }))
            : [],
        )
        setMissing(next === null)
        return
      }
      const next = await getCarrierTrip(carrierId, tripId)
      const assigned = next ? await listCarrierActiveShipments(carrierId) : []
      setTrip(next ? carrierTripView(next) : null)
      setShipments(assigned.filter((row) => row.trip_id === tripId))
      setMissing(next === null)
    } catch {
      setTrip(null)
      setShipments([])
      setMissing(false)
      setError(t('carrier.tripsErrorMessage'))
    } finally {
      setLoading(false)
      setConfirm(null)
    }
  }, [carrierId, previewMode, tripId])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  async function applyStatus(status: 'completed' | 'cancelled') {
    if (busy) {
      return
    }
    setBusy(true)
    setNotice(null)
    setActionError(null)
    try {
      if (previewMode) {
        const next = status === 'completed' ? completePreviewTrip(tripId) : cancelPreviewTrip(tripId)
        const view = previewTripView(next.id)
        if (!view) {
          setActionError(t('carrier.tripActionFailed'))
          setConfirm(null)
          return
        }
        setTrip(view)
      } else {
        const next = await updateCarrierTripStatus(carrierId, tripId, status)
        setTrip(carrierTripView(next))
      }
      setNotice(status === 'completed' ? t('carrier.tripCompleted') : t('carrier.tripCancelled'))
      setConfirm(null)
    } catch {
      setNotice(null)
      setActionError(t('carrier.tripActionFailed'))
      setConfirm(null)
    } finally {
      setBusy(false)
    }
  }

  if (loading && trip === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.petrol} />
        <Text style={styles.meta}>{t('carrier.tripsLoading')}</Text>
      </View>
    )
  }

  if (error && trip === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.tripsErrorTitle')} message={error} />
        <Pressable
          accessibilityRole="button"
          onPress={() => void load()}
          style={styles.action}
        >
          <Text style={styles.actionLabel}>{t('customer.retry')}</Text>
        </Pressable>
      </View>
    )
  }

  if (missing || trip === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.tripNotFoundTitle')} message={t('carrier.tripNotFoundMessage')} />
      </View>
    )
  }

  const display = trip.display
  const canManage = trip.canManage

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.card}>
        <Text style={styles.caption}>{t('carrier.tripsTitle')}</Text>
        <Text style={styles.title}>
          {trip.originCity} {t('customer.routeArrow')} {trip.destinationCity}
        </Text>
        <StatusBadge kind="trip" value={display} />
      </View>

      <RouteMap pickupCity={trip.originCity} destinationCity={trip.destinationCity} />

      <View style={styles.card}>
        <Row label={t('carrier.vehicleLabel')} value={trip.vehicleLabel} />
        <Row label={t('carrier.departureAt')} value={formatDateTime(trip.departureAt)} />
        <Row label={t('carrier.arrivalAt')} value={formatDateTime(trip.arrivalAt)} />
        <Row label={t('carrier.remainingWeight')} value={formatWeight(trip.availableWeightKg)} />
        <Row label={t('carrier.remainingVolume')} value={formatVolume(trip.availableVolumeM3)} />
        <Row
          label={t('carrier.matchingRadiusLabel')}
          value={trip.matchingRadiusKm === null ? t('common.emptyValue') : `${trip.matchingRadiusKm} km`}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{t('carrier.tripShipmentsTitle')}</Text>
        {shipments.length === 0 ? (
          <Text style={styles.meta}>{t('carrier.tripShipmentsEmpty')}</Text>
        ) : (
          shipments.map((row) => (
            <Pressable
              key={row.shipment_id}
              accessibilityRole="button"
              accessibilityLabel={`${t('carrier.openShipment')} ${formatShipmentRef(row.ref_no) || t('common.emptyValue')}`}
              onPress={() =>
                router.push({ pathname: '/carrier/shipments/[id]', params: { id: row.shipment_id } })
              }
              style={({ pressed }) => [styles.shipmentRow, pressed ? styles.pressed : null]}
            >
              <View style={styles.shipmentCopy}>
                <Text style={styles.value}>{formatShipmentRef(row.ref_no) || t('common.emptyValue')}</Text>
                <Text style={styles.meta}>
                  {row.pickup_city} {t('customer.routeArrow')} {row.delivery_city}
                </Text>
                <StatusBadge kind="request" value={row.status} />
              </View>
            </Pressable>
          ))
        )}
      </View>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {actionError ? <Text style={styles.actionError}>{actionError}</Text> : null}

      {confirm ? (
        <View style={styles.card}>
          <Text style={styles.section}>
            {confirm === 'complete' ? t('carrier.completeTripTitle') : t('carrier.cancelTripTitle')}
          </Text>
          <Text style={styles.meta}>
            {confirm === 'complete' ? t('carrier.completeTripMessage') : t('carrier.cancelTripMessage')}
          </Text>
          <ActionButton
            label={confirm === 'complete' ? t('carrier.confirmComplete') : t('carrier.confirmCancelTrip')}
            onPress={() => void applyStatus(confirm === 'complete' ? 'completed' : 'cancelled')}
            disabled={busy}
            tone={confirm === 'cancel' ? 'danger' : 'primary'}
          />
          <ActionButton label={t('carrier.keepTrip')} onPress={() => setConfirm(null)} tone="secondary" />
        </View>
      ) : (
        <View style={styles.actions}>
          {canManage ? (
            <>
              <ActionButton label={t('carrier.completeTrip')} onPress={() => setConfirm('complete')} />
              <ActionButton
                label={t('carrier.cancelTrip')}
                onPress={() => setConfirm('cancel')}
                tone="danger"
              />
            </>
          ) : (
            <Text style={styles.meta}>{t('carrier.tripClosedActions')}</Text>
          )}
        </View>
      )}
    </ScrollView>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.caption}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  )
}

function ActionButton({
  label,
  onPress,
  tone = 'primary',
  disabled = false,
}: {
  label: string
  onPress: () => void
  tone?: 'primary' | 'secondary' | 'danger'
  disabled?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        tone === 'secondary' ? styles.actionSecondary : null,
        tone === 'danger' ? styles.actionDanger : null,
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
      ]}
    >
      {disabled ? (
        <ActivityIndicator color={tone === 'secondary' ? colors.petrol : colors.ice} />
      ) : (
        <Text
          style={[
            styles.actionLabel,
            tone === 'secondary' ? styles.actionLabelSecondary : null,
            tone === 'danger' ? styles.actionLabelDanger : null,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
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
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
  },
  caption: {
    color: '#5E7A80',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: colors.petrol,
    fontSize: 24,
    fontWeight: '700',
  },
  section: {
    color: colors.petrol,
    fontSize: 17,
    fontWeight: '700',
  },
  row: {
    gap: 2,
  },
  value: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '600',
  },
  meta: {
    color: '#5E7A80',
    fontSize: 14,
  },
  notice: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '600',
  },
  actionError: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.6,
  },
  shipmentRow: {
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  shipmentCopy: {
    gap: spacing.xs,
  },
  actions: {
    gap: spacing.sm,
  },
  action: {
    minHeight: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  actionSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#D5E6EA',
  },
  actionDanger: {
    backgroundColor: colors.danger,
  },
  actionLabel: {
    color: colors.ice,
    fontSize: 15,
    fontWeight: '700',
  },
  actionLabelSecondary: {
    color: colors.petrol,
  },
  actionLabelDanger: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.88,
  },
})
