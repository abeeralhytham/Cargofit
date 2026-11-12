import { en, requestErrorText } from '@/lib/i18n/en'
import { useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SymbolView } from 'expo-symbols'

import { CustomerOffers } from '@/components/customer/CustomerOffers'
import { ShipmentTimeline } from '@/components/customer/ShipmentTimeline'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { TextField } from '@/components/ui/TextField'
import { formatDate, formatDimensions, formatVolume, formatWeight } from '@/lib/format'
import {
  cancelPreviewRequest,
  getPreviewRequestDetail,
  getPreviewShipmentTracking,
  reopenPreviewRequest,
  updatePreviewRequest,
} from '@/lib/preview-requests'
import type { ShipmentCarrier, StatusEvent } from '@/lib/queries/status'
import type { ShipmentPackage } from '@/lib/queries/packages'
import {
  cancelCustomerRequest,
  cancellationWindow,
  canCancelRequest,
  canEditRequest,
  canReopenRequest,
  getCustomerRequest,
  reopenCustomerRequest,
  updateCustomerRequest,
  validateRequestEdits,
  type CustomerRequestDetail,
  type RequestEdits,
} from '@/lib/queries/requests'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type LoadMode = 'initial' | 'pull' | 'focus'

function packageVolume(item: ShipmentPackage): number {
  return (item.lengthCm * item.widthCm * item.heightCm * item.quantity) / 1_000_000
}

function packageTotals(items: ShipmentPackage[]) {
  return items.reduce(
    (totals, item) => ({
      count: totals.count + item.quantity,
      weightKg: totals.weightKg + item.weightKg * item.quantity,
      volumeM3: totals.volumeM3 + packageVolume(item),
    }),
    { count: 0, weightKg: 0, volumeM3: 0 },
  )
}

function editsFrom(request: CustomerRequestDetail): RequestEdits {
  return {
    pickupAddress: request.pickupAddress,
    pickupCity: request.pickupCity,
    destinationAddress: request.destinationAddress,
    destinationCity: request.destinationCity,
    preferredPickupDate: request.preferredPickupDate.slice(0, 10),
  }
}

function display(value: string) {
  const trimmed = value.trim()
  return trimmed === '' ? '—' : trimmed
}

export function CustomerRequestDetails({ requestId }: { requestId: string }) {
  const { isPreview, profile } = useAuth()
  const customerId = profile?.id
  const [request, setRequest] = useState<CustomerRequestDetail | null>(null)
  const [missing, setMissing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<RequestEdits | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<'reopen' | 'cancel' | null>(null)
  const [timelineCreatedAt, setTimelineCreatedAt] = useState<string | null>(null)
  const [timelineEvents, setTimelineEvents] = useState<StatusEvent[]>([])
  const [timelineCarrier, setTimelineCarrier] = useState<ShipmentCarrier | null>(null)
  const [timelineDocument, setTimelineDocument] = useState<string | null>(null)
  const nextMode = useRef<LoadMode>('initial')

  const load = useCallback(
    async (mode: LoadMode) => {
      if (mode === 'pull') {
        setRefreshing(true)
      } else if (mode === 'initial') {
        setLoading(true)
      }
      try {
        const next =
          isPreview || customerId === 'preview'
            ? getPreviewRequestDetail(requestId)
            : await getCustomerRequest(customerId ?? '', requestId)
        setRequest(next)
        setMissing(next === null)
        setError(null)
        if (next && !canEditRequest(next.status)) {
          setEditing(false)
        }
        const tracking =
          isPreview || customerId === 'preview' ? getPreviewShipmentTracking(requestId) : null
        setTimelineCreatedAt(tracking?.createdAt ?? null)
        setTimelineEvents(tracking?.events ?? [])
        setTimelineCarrier(tracking?.carrier ?? null)
        setTimelineDocument(tracking?.transportDocument ?? null)
      } catch (err) {
        const message =
          err instanceof Error && err.message.trim() !== ''
            ? requestErrorText(err.message)
            : en.customer.requestsErrorMessage
        setError(message)
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [customerId, isPreview, requestId],
  )

  useFocusEffect(
    useCallback(() => {
      const mode = nextMode.current
      nextMode.current = 'focus'
      void load(mode)
    }, [load]),
  )

  function applyTracking(requestId: string) {
    const tracking =
      isPreview || customerId === 'preview' ? getPreviewShipmentTracking(requestId) : null
    setTimelineCreatedAt(tracking?.createdAt ?? null)
    setTimelineEvents(tracking?.events ?? [])
    setTimelineCarrier(tracking?.carrier ?? null)
    setTimelineDocument(tracking?.transportDocument ?? null)
  }

  async function run(action: () => Promise<CustomerRequestDetail> | CustomerRequestDetail, message: string) {
    setBusy(true)
    setNotice(null)
    setFormError(null)
    try {
      const next = await action()
      setRequest(next)
      setMissing(false)
      setError(null)
      setEditing(false)
      setNotice(message)
      applyTracking(next.id)
    } catch (err) {
      const text = err instanceof Error && err.message.trim() !== '' ? requestErrorText(err.message) : en.customer.requestsErrorMessage
      setFormError(text)
    } finally {
      setBusy(false)
    }
  }

  function startEdit() {
    if (!request || !canEditRequest(request.status) || busy) {
      return
    }
    setDraft(editsFrom(request))
    setFormError(null)
    setNotice(null)
    setConfirm(null)
    setEditing(true)
  }

  function saveEdit() {
    if (!request || !draft || busy) {
      return
    }
    const invalid = validateRequestEdits(draft)
    if (invalid) {
      setFormError(requestErrorText(invalid))
      return
    }
    void run(() => {
      if (isPreview || customerId === 'preview') {
        return updatePreviewRequest(request.id, draft)
      }
      return updateCustomerRequest(customerId ?? '', request.id, draft)
    }, en.customer.changesSaved)
  }

  function confirmReopen() {
    if (!request || !canReopenRequest(request.status) || busy) {
      return
    }
    setConfirm('reopen')
  }

  function confirmCancel() {
    if (!request || busy) {
      return
    }
    if (cancellationWindow(request.status, request.preferredPickupDate) === 'closed') {
      return
    }
    setConfirm('cancel')
  }

  function applyConfirm() {
    if (!request || !confirm || busy) {
      return
    }
    if (confirm === 'reopen') {
      void run(() => {
        if (isPreview || customerId === 'preview') {
          return reopenPreviewRequest(request.id)
        }
        return reopenCustomerRequest(customerId ?? '', request.id)
      }, en.customer.requestReopened)
    } else {
      void run(() => {
        if (isPreview || customerId === 'preview') {
          return cancelPreviewRequest(request.id)
        }
        return cancelCustomerRequest(customerId ?? '', request.id)
      }, en.customer.requestCancelled)
    }
    setConfirm(null)
  }

  if (loading && request === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.petrol} />
        <Text style={styles.muted}>{en.customer.loadingRequests}</Text>
      </View>
    )
  }

  if (error && request === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={en.customer.requestsErrorTitle} message={error} />
        <ActionButton label={en.customer.retry} onPress={() => void load('initial')} />
      </View>
    )
  }

  if (missing || request === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={en.customer.notFoundTitle} message={en.customer.notFoundMessage} />
      </View>
    )
  }

  const totals = packageTotals(request.packages)
  const timing = cancellationWindow(request.status, request.preferredPickupDate)
  const editAllowed = canEditRequest(request.status)
  const reopenAllowed = canReopenRequest(request.status)
  const cancelAllowed = canCancelRequest(request.status)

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
        <View style={styles.cardTop}>
          <View style={styles.mark}>
            <SymbolView
              name={{ ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' }}
              tintColor={colors.petrol}
              size={18}
            />
          </View>
          <View style={styles.titleCopy}>
            <Text style={styles.caption}>{en.customer.requestNumber}</Text>
            <Text style={styles.title}>{request.id}</Text>
          </View>
        </View>
        <StatusBadge kind="request" value={request.status} />
        {request.cancellation === 'late' ? <Text style={styles.late}>{en.customer.lateCancellationRecord}</Text> : null}
        {request.cancellation === 'free' ? <Text style={styles.note}>{en.customer.freeCancellationRecord}</Text> : null}
      </View>

      <View style={styles.card}>
        {editing && draft ? (
          <>
            <TextField
              label={en.customer.pickupLabel}
              value={draft.pickupCity}
              onChangeText={(pickupCity) => setDraft({ ...draft, pickupCity })}
              appearance="brand"
            />
            <TextField
              label={`${en.customer.pickupLabel} ${en.customer.addressLabel}`}
              value={draft.pickupAddress}
              onChangeText={(pickupAddress) => setDraft({ ...draft, pickupAddress })}
              appearance="brand"
            />
            <TextField
              label={en.customer.destinationLabel}
              value={draft.destinationCity}
              onChangeText={(destinationCity) => setDraft({ ...draft, destinationCity })}
              appearance="brand"
            />
            <TextField
              label={`${en.customer.destinationLabel} ${en.customer.addressLabel}`}
              value={draft.destinationAddress}
              onChangeText={(destinationAddress) => setDraft({ ...draft, destinationAddress })}
              appearance="brand"
            />
            <TextField
              label={`${en.customer.preferredPickupLabel} (${en.customer.dateHint})`}
              value={draft.preferredPickupDate}
              onChangeText={(preferredPickupDate) => setDraft({ ...draft, preferredPickupDate })}
              autoCapitalize="none"
              appearance="brand"
            />
          </>
        ) : (
          <>
            <Place
              icon={{ ios: 'mappin', android: 'location_on', web: 'location_on' }}
              label={en.customer.pickupLabel}
              city={request.pickupCity}
              address={request.pickupAddress}
            />
            <Place
              icon={{ ios: 'flag.fill', android: 'flag', web: 'flag' }}
              label={en.customer.destinationLabel}
              city={request.destinationCity}
              address={request.destinationAddress}
            />
            <View style={styles.field}>
              <View style={styles.fieldIcon}>
                <SymbolView
                  name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
                  tintColor={colors.petrol}
                  size={14}
                />
              </View>
              <View style={styles.fieldCopy}>
                <Text style={styles.caption}>{en.customer.preferredPickupLabel}</Text>
                <Text style={styles.value}>{display(formatDate(request.preferredPickupDate))}</Text>
              </View>
            </View>
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{en.customer.packagesTitle}</Text>
        <Text style={styles.value}>
          {totals.count} {totals.count === 1 ? en.customer.packageOne : en.customer.packageMany}
        </Text>
        {request.packages.length === 0 ? <Text style={styles.muted}>{en.customer.noPackages}</Text> : null}
        {request.packages.map((item) => (
          <View key={item.id} style={styles.packageRow}>
            <Text style={styles.value}>{item.description.trim() === '' ? en.customer.packagesTitle : item.description}</Text>
            <Text style={styles.muted}>
              {en.customer.quantityLabel}: {item.quantity}
            </Text>
            <Text style={styles.muted}>
              {en.customer.dimensionsLabel}: {formatDimensions(item.lengthCm, item.widthCm, item.heightCm)}
            </Text>
            <Text style={styles.muted}>
              {en.customer.weightLabel}: {formatWeight(item.weightKg * item.quantity)}
            </Text>
            <Text style={styles.muted}>
              {en.customer.volumeLabel}: {formatVolume(packageVolume(item))}
            </Text>
          </View>
        ))}
        <View style={styles.totals}>
          <Text style={styles.value}>
            {en.customer.totalWeight}: {formatWeight(totals.weightKg)}
          </Text>
          <Text style={styles.value}>
            {en.customer.totalVolume}: {formatVolume(totals.volumeM3)}
          </Text>
        </View>
      </View>

      <ShipmentTimeline
        status={request.status}
        createdAt={timelineCreatedAt}
        events={timelineEvents}
        carrier={timelineCarrier}
        transportDocument={timelineDocument}
      />

      <CustomerOffers requestId={request.id} onAccepted={() => void load('focus')} />

      {notice ? <Text style={styles.note}>{notice}</Text> : null}
      {formError ? <Text style={styles.late}>{formError}</Text> : null}
      {error ? <Text style={styles.late}>{error}</Text> : null}

      {confirm ? (
        <View style={styles.card}>
          <Text style={styles.section}>
            {confirm === 'reopen' ? en.customer.reopenConfirmTitle : en.customer.cancelConfirmTitle}
          </Text>
          <Text style={styles.muted}>
            {confirm === 'reopen'
              ? en.customer.reopenConfirmMessage
              : timing === 'free'
                ? en.customer.cancelFreeMessage
                : en.customer.cancelLateMessage}
          </Text>
          <ActionButton
            label={confirm === 'reopen' ? en.customer.reopenConfirm : en.customer.confirmCancel}
            onPress={applyConfirm}
            disabled={busy}
            tone={confirm === 'cancel' ? 'danger' : 'primary'}
          />
          <ActionButton label={en.customer.keepRequest} onPress={() => setConfirm(null)} disabled={busy} tone="secondary" />
        </View>
      ) : null}

      <View style={styles.actions}>
        {editing ? (
          <>
            <ActionButton label={en.customer.saveRequest} onPress={saveEdit} disabled={busy} />
            <ActionButton label={en.customer.discardEdit} onPress={() => setEditing(false)} disabled={busy} tone="secondary" />
          </>
        ) : (
          <>
            {editAllowed || reopenAllowed ? (
              <ActionButton label={en.customer.editRequest} onPress={startEdit} disabled={!editAllowed || busy} />
            ) : null}
            {reopenAllowed ? <Text style={styles.muted}>{en.customer.editLocked}</Text> : null}
            {reopenAllowed ? (
              <ActionButton label={en.customer.reopenRequest} onPress={confirmReopen} disabled={busy} tone="secondary" />
            ) : null}
            {cancelAllowed ? (
              <ActionButton label={en.customer.cancelRequest} onPress={confirmCancel} disabled={busy} tone="danger" />
            ) : null}
            {timing === 'closed' && request.status !== 'cancelled' ? (
              <Text style={styles.muted}>{en.customer.cancelBlocked}</Text>
            ) : null}
          </>
        )}
      </View>
    </ScrollView>
  )
}

function Place({
  icon,
  label,
  city,
  address,
}: {
  icon: { ios: 'mappin' | 'flag.fill'; android: 'location_on' | 'flag'; web: 'location_on' | 'flag' }
  label: string
  city: string
  address: string
}) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldIcon}>
        <SymbolView name={icon} tintColor={colors.petrol} size={14} />
      </View>
      <View style={styles.fieldCopy}>
        <Text style={styles.caption}>{label}</Text>
        <Text style={styles.value}>{display(city)}</Text>
        <Text style={styles.muted}>{display(address)}</Text>
      </View>
    </View>
  )
}

function ActionButton({
  label,
  onPress,
  disabled = false,
  tone = 'primary',
}: {
  label: string
  onPress: () => void
  disabled?: boolean
  tone?: 'primary' | 'secondary' | 'danger'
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
    gap: spacing.md,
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
  titleCopy: {
    flex: 1,
    gap: 2,
  },
  caption: {
    color: colors.textMuted,
    fontSize: 12,
  },
  title: {
    color: colors.petrol,
    fontSize: 18,
    fontWeight: '700',
  },
  section: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  value: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '600',
  },
  muted: {
    color: colors.textMuted,
    fontSize: 13,
  },
  note: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '600',
  },
  late: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  fieldIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
  },
  fieldCopy: {
    flex: 1,
    gap: 2,
  },
  packageRow: {
    gap: 2,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totals: {
    gap: 2,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actions: {
    gap: spacing.sm,
  },
  action: {
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
    paddingVertical: spacing.sm,
    paddingStart: spacing.md,
    paddingEnd: spacing.md,
  },
  actionSecondary: {
    backgroundColor: colors.lime,
  },
  actionDanger: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  actionLabel: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: '700',
  },
  actionLabelSecondary: {
    color: colors.petrol,
  },
  actionLabelDanger: {
    color: colors.danger,
  },
  pressed: {
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.4,
  },
})
