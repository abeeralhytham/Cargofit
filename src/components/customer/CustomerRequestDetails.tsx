import { requestErrorText, t } from '@/lib/i18n'
import { useFocusEffect } from 'expo-router'
import { useCallback, useMemo, useRef, useState } from 'react'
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
import { RouteMap } from '@/components/shared/RouteMap'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { DateOrTimeField } from '@/components/ui/DateOrTimeField'
import { EmptyState } from '@/components/ui/EmptyState'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { packageTotals, packageVolume } from '@/lib/customer-request-packages'
import { formatDate, formatDimensions, formatShipmentRef, formatVolume, formatWeight } from '@/lib/format'
import { saudiCities } from '@/lib/saudi-cities'
import {
  cancelPreviewRequest,
  getPreviewRequestDetail,
  getPreviewShipmentTracking,
  reopenPreviewRequest,
  updatePreviewRequest,
} from '@/lib/preview-requests'
import { getCustomerShipmentTracking, type ShipmentCarrier, type StatusEvent } from '@/lib/queries/status'
import {
  cancelCustomerRequest,
  cancellationWindow,
  canCancelRequest,
  canEditRequest,
  canReopenRequest,
  getCustomerRequest,
  reopenCustomerRequest,
  riyadhToday,
  updateCustomerRequest,
  validateRequestEdits,
  type CustomerRequestDetail,
  type RequestEdits,
} from '@/lib/queries/requests'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type LoadMode = 'initial' | 'pull' | 'focus'

function editsFrom(request: CustomerRequestDetail): RequestEdits {
  return {
    pickupAddress: request.pickupAddress,
    pickupCity: request.pickupCity,
    destinationAddress: request.destinationAddress,
    destinationCity: request.destinationCity,
    preferredPickupDate: request.preferredPickupDate.slice(0, 10),
  }
}

function displayIsoDate(value: string): string {
  if (value.trim() === '') {
    return ''
  }
  return formatDate(`${value.trim()}T12:00:00+03:00`)
}

function display(value: string) {
  const trimmed = value.trim()
  return trimmed === '' ? t('common.emptyValue') : trimmed
}

export function CustomerRequestDetails({ requestId }: { requestId: string }) {
  const { session, isPreview, profile } = useAuth()
  const customerId = profile?.id
  const previewActions = session === null && (isPreview || customerId === 'preview')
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
  const [openField, setOpenField] = useState<'pickupCity' | 'destinationCity' | 'pickupDate' | null>(null)
  const today = riyadhToday()
  const minimumPickupDate = useMemo(() => new Date(`${today}T12:00:00+03:00`), [today])
  const [timelineCreatedAt, setTimelineCreatedAt] = useState<string | null>(null)
  const [timelineEvents, setTimelineEvents] = useState<StatusEvent[]>([])
  const [timelineCarrier, setTimelineCarrier] = useState<ShipmentCarrier | null>(null)
  const [timelineDocument, setTimelineDocument] = useState<string | null>(null)
  const nextMode = useRef<LoadMode>('initial')

  const syncTimeline = useCallback(async (next: CustomerRequestDetail | null) => {
    if (!next) {
      setTimelineCreatedAt(null)
      setTimelineEvents([])
      setTimelineCarrier(null)
      setTimelineDocument(null)
      return
    }
    if (previewActions) {
      const tracking = getPreviewShipmentTracking(next.id)
      setTimelineCreatedAt(next.createdAt.trim() ? next.createdAt : (tracking?.createdAt ?? null))
      setTimelineEvents(tracking?.events ?? [])
      setTimelineCarrier(tracking?.carrier ?? null)
      setTimelineDocument(tracking?.transportDocument ?? null)
      return
    }
    const tracking = await getCustomerShipmentTracking(next.id)
    setTimelineCreatedAt(next.createdAt.trim() ? next.createdAt : null)
    setTimelineEvents(tracking.events)
    setTimelineCarrier(tracking.carrier)
    setTimelineDocument(tracking.transportDocument)
  }, [previewActions])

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
        await syncTimeline(next)
      } catch (err) {
        console.error(err)
        const message =
          err instanceof Error && err.message.trim() !== ''
            ? requestErrorText(err.message)
            : t('customer.requestsErrorMessage')
        setError(message)
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [customerId, isPreview, requestId, syncTimeline],
  )

  useFocusEffect(
    useCallback(() => {
      const mode = nextMode.current
      nextMode.current = 'focus'
      void load(mode)
    }, [load]),
  )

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
      await syncTimeline(next)
    } catch (err) {
      console.error(err)
      const text = err instanceof Error && err.message.trim() !== '' ? requestErrorText(err.message) : t('customer.requestsErrorMessage')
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
    setOpenField(null)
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
    }, t('customer.changesSaved'))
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
        if (previewActions) {
          return reopenPreviewRequest(request.id)
        }
        return reopenCustomerRequest(customerId ?? '', request.id)
      }, t('customer.requestReopened'))
    } else {
      void run(() => {
        if (previewActions) {
          return cancelPreviewRequest(request.id)
        }
        return cancelCustomerRequest(customerId ?? '', request.id)
      }, t('customer.requestCancelled'))
    }
    setConfirm(null)
  }

  if (loading && request === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.petrol} />
        <Text style={styles.muted}>{t('customer.loadingRequests')}</Text>
      </View>
    )
  }

  if (error && request === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('customer.requestsErrorTitle')} message={error} />
        <ActionButton label={t('customer.retry')} onPress={() => void load('initial')} />
      </View>
    )
  }

  if (missing || request === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('customer.notFoundTitle')} message={t('customer.notFoundMessage')} />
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
            <Text style={styles.caption}>{t('customer.requestNumber')}</Text>
            <Text style={styles.title}>{formatShipmentRef(request.refNo) || t('common.emptyValue')}</Text>
          </View>
        </View>
        <StatusBadge kind="request" value={request.status} />
        {request.cancellation === 'late' ? <Text style={styles.late}>{t('customer.lateCancellationRecord')}</Text> : null}
        {request.cancellation === 'free' ? <Text style={styles.note}>{t('customer.freeCancellationRecord')}</Text> : null}
      </View>

      <View style={styles.card}>
        {editing && draft ? (
          <>
            <SelectField
              label={t('customer.pickupLabel')}
              value={draft.pickupCity}
              placeholder={t('carrier.chooseCity')}
              open={openField === 'pickupCity'}
              onToggle={() => setOpenField(openField === 'pickupCity' ? null : 'pickupCity')}
              options={saudiCities.map((city) => ({ key: city, label: city }))}
              onSelect={(pickupCity) => {
                setDraft({ ...draft, pickupCity })
                setOpenField(null)
              }}
            />
            <TextField
              label={`${t('customer.pickupLabel')} ${t('customer.addressLabel')}`}
              value={draft.pickupAddress}
              onChangeText={(pickupAddress) => setDraft({ ...draft, pickupAddress })}
              appearance="brand"
            />
            <SelectField
              label={t('customer.destinationLabel')}
              value={draft.destinationCity}
              placeholder={t('carrier.chooseCity')}
              open={openField === 'destinationCity'}
              onToggle={() => setOpenField(openField === 'destinationCity' ? null : 'destinationCity')}
              options={saudiCities.map((city) => ({ key: city, label: city }))}
              onSelect={(destinationCity) => {
                setDraft({ ...draft, destinationCity })
                setOpenField(null)
              }}
            />
            <TextField
              label={`${t('customer.destinationLabel')} ${t('customer.addressLabel')}`}
              value={draft.destinationAddress}
              onChangeText={(destinationAddress) => setDraft({ ...draft, destinationAddress })}
              appearance="brand"
            />
            <DateOrTimeField
              label={`${t('customer.preferredPickupLabel')} (${t('customer.dateHint')})`}
              mode="date"
              value={draft.preferredPickupDate}
              displayValue={displayIsoDate(draft.preferredPickupDate)}
              placeholder={t('carrier.chooseDate')}
              open={openField === 'pickupDate'}
              minimumDate={minimumPickupDate}
              onOpen={() => setOpenField(openField === 'pickupDate' ? null : 'pickupDate')}
              onClose={() => setOpenField(null)}
              onChange={(preferredPickupDate) => setDraft({ ...draft, preferredPickupDate })}
              companionDate={draft.preferredPickupDate}
              companionTime=""
            />
          </>
        ) : (
          <>
            <Place
              icon={{ ios: 'mappin', android: 'location_on', web: 'location_on' }}
              label={t('customer.pickupLabel')}
              city={request.pickupCity}
              address={request.pickupAddress}
            />
            <Place
              icon={{ ios: 'flag.fill', android: 'flag', web: 'flag' }}
              label={t('customer.destinationLabel')}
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
                <Text style={styles.caption}>{t('customer.preferredPickupLabel')}</Text>
                <Text style={styles.value}>{display(formatDate(request.preferredPickupDate))}</Text>
              </View>
            </View>
          </>
        )}
      </View>

      {!editing ? (
        <RouteMap pickupCity={request.pickupCity} destinationCity={request.destinationCity} />
      ) : null}

      <View style={styles.card}>
        <Text style={styles.section}>{t('customer.packagesTitle')}</Text>
        <Text style={styles.value}>
          {totals.count} {totals.count === 1 ? t('customer.packageOne') : t('customer.packageMany')}
        </Text>
        {request.packages.length === 0 ? <Text style={styles.muted}>{t('customer.noPackages')}</Text> : null}
        {request.packages.map((item) => (
          <View key={item.id} style={styles.packageRow}>
            <Text style={styles.value}>{item.description.trim() === '' ? t('customer.packagesTitle') : item.description}</Text>
            <Text style={styles.muted}>
              {t('customer.quantityLabel')}: {item.quantity}
            </Text>
            <Text style={styles.muted}>
              {t('customer.dimensionsLabel')}: {formatDimensions(item.lengthCm, item.widthCm, item.heightCm)}
            </Text>
            <Text style={styles.muted}>
              {t('customer.weightLabel')}: {formatWeight(item.weightKg * item.quantity)}
            </Text>
            <Text style={styles.muted}>
              {t('customer.volumeLabel')}: {formatVolume(packageVolume(item))}
            </Text>
          </View>
        ))}
        <View style={styles.totals}>
          <Text style={styles.value}>
            {t('customer.totalWeight')}: {formatWeight(totals.weightKg)}
          </Text>
          <Text style={styles.value}>
            {t('customer.totalVolume')}: {formatVolume(totals.volumeM3)}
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

      <CustomerOffers
        requestId={request.id}
        shipmentRef={formatShipmentRef(request.refNo)}
        onAccepted={() => void load('focus')}
      />

      {notice ? <Text style={styles.note}>{notice}</Text> : null}
      {formError ? <Text style={styles.late}>{formError}</Text> : null}
      {error ? <Text style={styles.late}>{error}</Text> : null}

      {confirm ? (
        <View style={styles.card}>
          <Text style={styles.section}>
            {confirm === 'reopen' ? t('customer.reopenConfirmTitle') : t('customer.cancelConfirmTitle')}
          </Text>
          <Text style={styles.muted}>
            {confirm === 'reopen'
              ? t('customer.reopenConfirmMessage')
              : timing === 'free'
                ? t('customer.cancelFreeMessage')
                : t('customer.cancelLateMessage')}
          </Text>
          <ActionButton
            label={confirm === 'reopen' ? t('customer.reopenConfirm') : t('customer.confirmCancel')}
            onPress={applyConfirm}
            disabled={busy}
            tone={confirm === 'cancel' ? 'danger' : 'primary'}
          />
          <ActionButton label={t('customer.keepRequest')} onPress={() => setConfirm(null)} disabled={busy} tone="secondary" />
        </View>
      ) : null}

      <View style={styles.actions}>
        {editing ? (
          <>
            <ActionButton label={t('customer.saveRequest')} onPress={saveEdit} disabled={busy} />
            <ActionButton label={t('customer.discardEdit')} onPress={() => setEditing(false)} disabled={busy} tone="secondary" />
          </>
        ) : (
          <>
            {editAllowed || reopenAllowed ? (
              <ActionButton label={t('customer.editRequest')} onPress={startEdit} disabled={!editAllowed || busy} />
            ) : null}
            {reopenAllowed ? <Text style={styles.muted}>{t('customer.editLocked')}</Text> : null}
            {reopenAllowed ? (
              <ActionButton label={t('customer.reopenRequest')} onPress={confirmReopen} disabled={busy} tone="secondary" />
            ) : null}
            {cancelAllowed ? (
              <ActionButton label={t('customer.cancelRequest')} onPress={confirmCancel} disabled={busy} tone="danger" />
            ) : null}
            {timing === 'closed' && request.status !== 'cancelled' ? (
              <Text style={styles.muted}>{t('customer.cancelBlocked')}</Text>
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
