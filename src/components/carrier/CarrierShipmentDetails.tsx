import { en } from '@/lib/i18n/en'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { ShipmentTimeline } from '@/components/customer/ShipmentTimeline'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { TextField } from '@/components/ui/TextField'
import { formatDate, formatDimensions, formatVolume, formatWeight } from '@/lib/format'
import {
  advanceCarrierShipment,
  loadCarrierShipment,
  nextShipmentStatus,
  type CarrierShipment,
  type CarrierShipmentPackage,
} from '@/lib/preview-carrier-shipments'
import type { RequestStatus } from '@/lib/queries/requests'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Phase = 'loading' | 'ready' | 'empty' | 'error'

function actionLabel(next: RequestStatus): string {
  if (next === 'picked_up') {
    return en.carrier.markPickedUp
  }
  if (next === 'in_transit') {
    return en.carrier.markInTransit
  }
  return en.carrier.markDelivered
}

function confirmCopy(next: RequestStatus): { title: string; message: string } {
  if (next === 'picked_up') {
    return { title: en.carrier.confirmPickedUpTitle, message: en.carrier.confirmPickedUpMessage }
  }
  if (next === 'in_transit') {
    return { title: en.carrier.confirmInTransitTitle, message: en.carrier.confirmInTransitMessage }
  }
  return { title: en.carrier.confirmDeliveredTitle, message: en.carrier.confirmDeliveredMessage }
}

function successMessage(status: RequestStatus): string {
  if (status === 'picked_up') {
    return en.carrier.statusUpdatedPickedUp
  }
  if (status === 'in_transit') {
    return en.carrier.statusUpdatedInTransit
  }
  return en.carrier.statusUpdatedDelivered
}

export function CarrierShipmentDetails({ shipmentId }: { shipmentId: string }) {
  const [phase, setPhase] = useState<Phase>('loading')
  const [shipment, setShipment] = useState<CarrierShipment | null>(null)
  const [confirmNext, setConfirmNext] = useState<RequestStatus | null>(null)
  const [documentNumber, setDocumentNumber] = useState('')
  const [documentError, setDocumentError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setPhase('loading')
    setConfirmNext(null)
    setDocumentNumber('')
    setDocumentError(null)
    try {
      const next = await loadCarrierShipment(shipmentId)
      setShipment(next)
      setPhase(next ? 'ready' : 'empty')
    } catch {
      setShipment(null)
      setPhase('error')
    }
  }, [shipmentId])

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

  function applyUpdate() {
    if (!shipment || !confirmNext || busy) {
      return
    }
    if (confirmNext === 'picked_up' && documentNumber.trim() === '') {
      setDocumentError(en.carrier.transportDocumentRequired)
      return
    }
    setBusy(true)
    try {
      const next = advanceCarrierShipment(shipment.shipment_id, {
        transportDocument: documentNumber,
      })
      setShipment(next)
      setNotice(successMessage(next.status))
      setConfirmNext(null)
      setDocumentError(null)
      setPhase('ready')
    } catch (err) {
      const code = err instanceof Error ? err.message : ''
      setDocumentError(
        code === 'transport_document_required'
          ? en.carrier.transportDocumentRequired
          : en.carrier.shipmentErrorMessage,
      )
    } finally {
      setBusy(false)
    }
  }

  if (phase === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.petrol} />
        <Text style={styles.muted}>{en.carrier.shipmentLoading}</Text>
      </View>
    )
  }

  if (phase === 'error') {
    return (
      <View style={styles.center}>
        <EmptyState title={en.carrier.shipmentErrorTitle} message={en.carrier.shipmentErrorMessage} />
        <Button label={en.carrier.shipmentRetry} variant="brand" onPress={() => void load()} />
      </View>
    )
  }

  if (phase === 'empty' || shipment === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={en.carrier.shipmentEmptyTitle} message={en.carrier.shipmentEmptyMessage} />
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
    >
      <View style={styles.card}>
        <Text style={styles.caption}>{en.carrier.shipmentIdLabel}</Text>
        <Text style={styles.title}>{shipment.shipment_id}</Text>
        <StatusBadge kind="request" value={shipment.status} />
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{en.carrier.shipmentTitle}</Text>
        <Row label={en.carrier.customerLabel} value={shipment.customer_name} />
        <Row label={en.carrier.customerPhoneLabel} value={shipment.customer_phone} />
        <Row label={en.customer.pickupLabel} value={shipment.pickup_city} />
        <Row label={en.customer.addressLabel} value={shipment.pickup_address} />
        <Row label={en.customer.destinationLabel} value={shipment.delivery_city} />
        <Row label={en.customer.addressLabel} value={shipment.delivery_address} />
        <Row
          label={en.customer.preferredPickupLabel}
          value={formatDate(shipment.preferred_pickup_date)}
        />
        <Row label={en.customer.totalWeight} value={formatWeight(shipment.total_weight)} />
        <Row label={en.customer.totalVolume} value={formatVolume(shipment.total_volume)} />
        {shipment.transport_document_number ? (
          <Row label={en.customer.transportDocument} value={shipment.transport_document_number} />
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{en.carrier.shipmentPackagesTitle}</Text>
        {shipment.packages.length === 0 ? (
          <Text style={styles.muted}>{en.customer.noPackages}</Text>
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
          {confirmNext === 'picked_up' ? (
            <>
              <Text style={styles.muted}>{en.carrier.transportDocumentHint}</Text>
              <TextField
                label={en.carrier.transportDocumentLabel}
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
            label={en.carrier.confirmStatusUpdate}
            variant="brand"
            onPress={applyUpdate}
            disabled={busy}
          />
          <Button
            label={en.carrier.keepShipmentStatus}
            variant="secondary"
            onPress={cancelUpdate}
            disabled={busy}
          />
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.section}>{en.carrier.updateStatusTitle}</Text>
          <Text style={styles.muted}>{en.carrier.updateStatusHint}</Text>
          {next ? (
            <ActionButton label={actionLabel(next)} onPress={beginUpdate} />
          ) : (
            <Text style={styles.muted}>{en.carrier.shipmentClosedActions}</Text>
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
        {en.customer.dimensionsLabel}:{' '}
        {formatDimensions(item.length_cm, item.width_cm, item.height_cm)}
      </Text>
      <Text style={styles.muted}>
        {en.customer.quantityLabel}: {item.quantity}
      </Text>
      <Text style={styles.muted}>
        {en.customer.weightLabel}: {formatWeight(item.weight_kg * item.quantity)}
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
