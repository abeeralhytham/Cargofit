import { t } from '@/lib/i18n'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { ShipmentTimeline } from '@/components/customer/ShipmentTimeline'
import { RouteMap } from '@/components/shared/RouteMap'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { TextField } from '@/components/ui/TextField'
import { formatDate, formatDimensions, formatShipmentRef, formatVolume, formatWeight } from '@/lib/format'
import {
  advanceCarrierShipment,
  loadCarrierShipment,
  nextShipmentStatus,
  type CarrierShipmentPackage,
} from '@/lib/preview-carrier-shipments'
import type { RequestStatus } from '@/lib/queries/requests'
import {
  advanceCarrierShipmentStatus,
  getCarrierShipment,
  setCarrierTransportDocument,
  type CarrierShipmentDetail,
} from '@/lib/queries/shipments'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Phase = 'loading' | 'ready' | 'empty' | 'error'

function actionLabel(next: RequestStatus): string {
  if (next === 'picked_up') {
    return t('carrier.markPickedUp')
  }
  if (next === 'in_transit') {
    return t('carrier.markInTransit')
  }
  return t('carrier.markDelivered')
}

function confirmCopy(next: RequestStatus): { title: string; message: string } {
  if (next === 'picked_up') {
    return { title: t('carrier.confirmPickedUpTitle'), message: t('carrier.confirmPickedUpMessage') }
  }
  if (next === 'in_transit') {
    return { title: t('carrier.confirmInTransitTitle'), message: t('carrier.confirmInTransitMessage') }
  }
  return { title: t('carrier.confirmDeliveredTitle'), message: t('carrier.confirmDeliveredMessage') }
}

function successMessage(status: RequestStatus): string {
  if (status === 'picked_up') {
    return t('carrier.statusUpdatedPickedUp')
  }
  if (status === 'in_transit') {
    return t('carrier.statusUpdatedInTransit')
  }
  return t('carrier.statusUpdatedDelivered')
}

export function CarrierShipmentDetails({ shipmentId }: { shipmentId: string }) {
  const { session, isPreview, profile } = useAuth()
  const carrierId = profile?.id ?? ''
  const previewMode = session === null && (isPreview || carrierId === 'preview' || !isSupabaseConfigured)
  const [phase, setPhase] = useState<Phase>('loading')
  const [shipment, setShipment] = useState<CarrierShipmentDetail | null>(null)
  const [confirmNext, setConfirmNext] = useState<RequestStatus | null>(null)
  const [documentNumber, setDocumentNumber] = useState('')
  const [documentError, setDocumentError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async (mode: 'initial' | 'pull' = 'initial') => {
    if (mode === 'pull') {
      setRefreshing(true)
    } else {
      setPhase('loading')
      setConfirmNext(null)
      setDocumentNumber('')
      setDocumentError(null)
    }
    try {
      const next = previewMode ? await loadCarrierShipment(shipmentId) : await getCarrierShipment(carrierId, shipmentId)
      setShipment(next)
      setPhase(next ? 'ready' : 'empty')
    } catch {
      if (mode !== 'pull') {
        setShipment(null)
        setPhase('error')
      }
    } finally {
      setRefreshing(false)
    }
  }, [carrierId, previewMode, shipmentId])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  function beginUpdate() {
    if (!shipment || busy) {
      return
    }
    const next = nextShipmentStatus(shipment.status)
    if (!next) {
      return
    }
    setNotice(null)
    setDocumentError(null)
    setDocumentNumber(shipment.transport_document_number ?? '')
    setConfirmNext(next)
  }

  function cancelUpdate() {
    setConfirmNext(null)
    setDocumentError(null)
    setBusy(false)
  }

  async function applyUpdate() {
    if (!shipment || !confirmNext || busy) {
      return
    }
    const document = documentNumber.trim()
    if (confirmNext === 'picked_up' && document === '') {
      setDocumentError(t('carrier.transportDocumentRequired'))
      return
    }
    setBusy(true)
    try {
      if (previewMode) {
        const next = advanceCarrierShipment(shipment.shipment_id, {
          transportDocument: documentNumber,
        })
        setShipment(next)
        setNotice(successMessage(next.status))
        setConfirmNext(null)
        setDocumentError(null)
        setPhase('ready')
        return
      }
      const expected = shipment.status
      if ((expected === 'confirmed' || expected === 'picked_up') && document !== '') {
        await setCarrierTransportDocument(shipment.shipment_id, document)
      }
      try {
        await advanceCarrierShipmentStatus(shipment.shipment_id, expected)
      } catch (err) {
        const message = err instanceof Error ? err.message : ''
        if (!message.includes('Status already updated')) {
          throw err
        }
        const fresh = await getCarrierShipment(carrierId, shipment.shipment_id)
        setShipment(fresh)
        setPhase(fresh ? 'ready' : 'empty')
        setConfirmNext(null)
        setDocumentError(null)
        setNotice(t('carrier.statusAlreadyUpdated'))
        return
      }
      const fresh = await getCarrierShipment(carrierId, shipment.shipment_id)
      setShipment(fresh)
      setPhase(fresh ? 'ready' : 'empty')
      setNotice(fresh ? successMessage(fresh.status) : null)
      setConfirmNext(null)
      setDocumentError(null)
    } catch (err) {
      const code = err instanceof Error ? err.message : ''
      setDocumentError(
        code === 'transport_document_required'
          ? t('carrier.transportDocumentRequired')
          : t('carrier.shipmentErrorMessage'),
      )
    } finally {
      setBusy(false)
    }
  }

  if (phase === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.petrol} />
        <Text style={styles.muted}>{t('carrier.shipmentLoading')}</Text>
      </View>
    )
  }

  if (phase === 'error') {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.shipmentErrorTitle')} message={t('carrier.shipmentErrorMessage')} />
        <Button label={t('carrier.shipmentRetry')} variant="brand" onPress={() => void load()} />
      </View>
    )
  }

  if (phase === 'empty' || shipment === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.shipmentEmptyTitle')} message={t('carrier.shipmentEmptyMessage')} />
      </View>
    )
  }

  const next = nextShipmentStatus(shipment.status)
  const confirm = confirmNext ? confirmCopy(confirmNext) : null

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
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
        <Text style={styles.caption}>{t('carrier.shipmentIdLabel')}</Text>
        <Text style={styles.title}>{formatShipmentRef(shipment.ref_no) || t('common.emptyValue')}</Text>
        <StatusBadge kind="request" value={shipment.status} />
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{t('carrier.shipmentTitle')}</Text>
        <Row label={t('carrier.customerLabel')} value={shipment.customer_name} />
        <Row label={t('carrier.customerPhoneLabel')} value={shipment.customer_phone} />
        <Row label={t('customer.pickupLabel')} value={shipment.pickup_city} />
        <Row label={t('customer.addressLabel')} value={shipment.pickup_address} />
        <Row label={t('customer.destinationLabel')} value={shipment.delivery_city} />
        <Row label={t('customer.addressLabel')} value={shipment.delivery_address} />
        <Row
          label={t('customer.preferredPickupLabel')}
          value={formatDate(shipment.preferred_pickup_date)}
        />
        <Row label={t('customer.totalWeight')} value={formatWeight(shipment.total_weight)} />
        <Row label={t('customer.totalVolume')} value={formatVolume(shipment.total_volume)} />
        {shipment.transport_document_number ? (
          <Row label={t('customer.transportDocument')} value={shipment.transport_document_number} />
        ) : null}
      </View>

      <RouteMap pickupCity={shipment.pickup_city} destinationCity={shipment.delivery_city} />

      <View style={styles.card}>
        <Text style={styles.section}>{t('carrier.shipmentPackagesTitle')}</Text>
        {shipment.packages.length === 0 ? (
          <Text style={styles.muted}>{t('customer.noPackages')}</Text>
        ) : (
          shipment.packages.map((item, index) => <PackageBlock key={`${item.description}-${index}`} item={item} />)
        )}
      </View>

      <ShipmentTimeline
        status={shipment.status}
        createdAt={shipment.created_at}
        events={shipment.status_history}
        carrier={null}
        transportDocument={shipment.transport_document_number}
      />

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      {confirm && confirmNext ? (
        <View style={styles.card}>
          <Text style={styles.section}>{confirm.title}</Text>
          <Text style={styles.muted}>{confirm.message}</Text>
          {(previewMode ? confirmNext === 'picked_up' : shipment.status === 'confirmed' || shipment.status === 'picked_up') ? (
            <>
              {confirmNext === 'picked_up' ? <Text style={styles.muted}>{t('carrier.transportDocumentHint')}</Text> : null}
              <TextField
                label={t('carrier.transportDocumentLabel')}
                value={documentNumber}
                onChangeText={(value) => {
                  setDocumentNumber(value)
                  setDocumentError(null)
                }}
                autoCapitalize="characters"
              />
              {documentError ? <Text style={styles.error}>{documentError}</Text> : null}
            </>
          ) : documentError ? (
            <Text style={styles.error}>{documentError}</Text>
          ) : null}
          <Button
            label={t('carrier.confirmStatusUpdate')}
            variant="brand"
            onPress={() => void applyUpdate()}
            disabled={busy}
          />
          <Button
            label={t('carrier.keepShipmentStatus')}
            variant="secondary"
            onPress={cancelUpdate}
            disabled={busy}
          />
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.section}>{t('carrier.updateStatusTitle')}</Text>
          <Text style={styles.muted}>{t('carrier.updateStatusHint')}</Text>
          {next ? (
            <ActionButton label={actionLabel(next)} onPress={beginUpdate} />
          ) : (
            <Text style={styles.muted}>{t('carrier.shipmentClosedActions')}</Text>
          )}
        </View>
      )}
    </ScrollView>
  )
}

function PackageBlock({ item }: { item: CarrierShipmentPackage }) {
  return (
    <View style={styles.packageBlock}>
      <Text style={styles.value}>{item.description}</Text>
      <Text style={styles.muted}>
        {t('customer.dimensionsLabel')}:{' '}
        {formatDimensions(item.length_cm, item.width_cm, item.height_cm)}
      </Text>
      <Text style={styles.muted}>
        {t('customer.quantityLabel')}: {item.quantity}
      </Text>
      <Text style={styles.muted}>
        {t('customer.weightLabel')}: {formatWeight(item.weight_kg * item.quantity)}
      </Text>
    </View>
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

function ActionButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed ? styles.pressed : null]}
    >
      <Text style={styles.actionLabel}>{label}</Text>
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
    gap: spacing.md,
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
  muted: {
    color: '#5E7A80',
    fontSize: 14,
  },
  notice: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '600',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  packageBlock: {
    gap: 2,
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  action: {
    minHeight: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
    marginTop: spacing.xs,
  },
  actionLabel: {
    color: colors.ice,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.88,
  },
})
