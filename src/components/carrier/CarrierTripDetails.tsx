import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDateTime, formatVolume, formatWeight } from '@/lib/format'
import {
  listCarrierShipmentsForTrip,
  type CarrierShipment,
} from '@/lib/preview-carrier-shipments'
import {
  cancelPreviewTrip,
  completePreviewTrip,
  getPreviewTrip,
  tripDisplayStatus,
  tripVehicleLabel,
  type PreviewTrip,
} from '@/lib/preview-trips'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

export function CarrierTripDetails({ tripId }: { tripId: string }) {
  const [trip, setTrip] = useState<PreviewTrip | null>(null)
  const [shipments, setShipments] = useState<CarrierShipment[]>([])
  const [missing, setMissing] = useState(false)
  const [confirm, setConfirm] = useState<'complete' | 'cancel' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useFocusEffect(
    useCallback(() => {
      const next = getPreviewTrip(tripId)
      setTrip(next)
      setShipments(listCarrierShipmentsForTrip(tripId))
      setMissing(next === null)
      setConfirm(null)
    }, [tripId]),
  )

  if (missing || trip === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('common.comingSoon')} message={t('carrier.tripDetailsHint')} />
      </View>
    )
  }

  const display = tripDisplayStatus(trip)
  const canManage = trip.status === 'active'

  function applyComplete() {
    try {
      setTrip(completePreviewTrip(tripId))
      setNotice(t('carrier.tripCompleted'))
      setConfirm(null)
    } catch {
      setConfirm(null)
    }
  }

  function applyCancel() {
    try {
      setTrip(cancelPreviewTrip(tripId))
      setNotice(t('carrier.tripCancelled'))
      setConfirm(null)
    } catch {
      setConfirm(null)
    }
  }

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

      <View style={styles.card}>
        <Row label={t('carrier.vehicleLabel')} value={tripVehicleLabel(trip)} />
        <Row label={t('carrier.departureAt')} value={formatDateTime(trip.departureAt)} />
        <Row label={t('carrier.arrivalAt')} value={formatDateTime(trip.arrivalAt)} />
        <Row label={t('carrier.remainingWeight')} value={formatWeight(trip.availableWeightKg)} />
        <Row label={t('carrier.remainingVolume')} value={formatVolume(trip.availableVolumeM3)} />
        <Row
          label={t('carrier.matchingRadiusLabel')}
          value={`${trip.matchingRadiusKm} km`}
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
              accessibilityLabel={`${t('carrier.openShipment')} ${row.shipment_id}`}
              onPress={() =>
                router.push({ pathname: '/carrier/shipments/[id]', params: { id: row.shipment_id } })
              }
              style={({ pressed }) => [styles.shipmentRow, pressed ? styles.pressed : null]}
            >
              <View style={styles.shipmentCopy}>
                <Text style={styles.value}>{row.shipment_id}</Text>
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
            onPress={confirm === 'complete' ? applyComplete : applyCancel}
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
}: {
  label: string
  onPress: () => void
  tone?: 'primary' | 'secondary' | 'danger'
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        tone === 'secondary' ? styles.actionSecondary : null,
        tone === 'danger' ? styles.actionDanger : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <Text
        style={[
          styles.actionLabel,
          tone === 'secondary' ? styles.actionLabelSecondary : null,
          tone === 'danger' ? styles.actionLabelDanger : null,
        ]}
      >
        {label}
      </Text>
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
