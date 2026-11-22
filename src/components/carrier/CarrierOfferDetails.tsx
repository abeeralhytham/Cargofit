import { t } from '@/lib/i18n'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import { router, useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { createElement, useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { navigateBack } from '@/components/shared/BackButton'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDate, formatDateTime, formatSAR, formatShipmentRef } from '@/lib/format'
import {
  getPreviewCarrierOffer,
  updatePreviewCarrierOffer,
  withdrawPreviewCarrierOffer,
} from '@/lib/preview-carrier-offers'
import {
  canChangeOffer,
  getCarrierOffer,
  updateCarrierOffer,
  withdrawCarrierOffer,
  type CarrierOffer,
} from '@/lib/queries/offers'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

function parsePrice(value: string): number | null {
  const normalized = value.replace(/,/g, '').trim()
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null
  }
  const amount = Number(normalized)
  return Number.isFinite(amount) && amount > 0 ? amount : null
}

function groupPrice(raw: string): string {
  const cleaned = raw.replace(/,/g, '').replace(/[^\d.]/g, '')
  const dot = cleaned.indexOf('.')
  const whole = (dot === -1 ? cleaned : cleaned.slice(0, dot)).replace(/^0+(?=\d)/, '')
  const fraction = dot === -1 ? '' : cleaned.slice(dot + 1).replace(/\./g, '').slice(0, 2)
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  if (dot === -1) {
    return grouped
  }
  return `${grouped === '' ? '0' : grouped}.${fraction}`
}

function riyadhInputToDate(value: string): Date | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) {
    return null
  }
  const date = new Date(`${match[1]}T${match[2]}:${match[3]}:00+03:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

function toRiyadhInput(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date)
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  const hour = read('hour') === '24' ? '00' : read('hour')
  return `${read('year')}-${read('month')}-${read('day')}T${hour}:${read('minute')}`
}

function actionError(err: unknown): string {
  const message = err instanceof Error ? err.message : ''
  if (message === 'edit_only_pending') {
    return t('carrier.offerEditOnlyPending')
  }
  if (message === 'not_found') {
    return t('carrier.offerNotFoundMessage')
  }
  return message.trim() !== '' ? message : t('carrier.offersErrorMessage')
}

export function CarrierOfferDetails({ offerId }: { offerId: string }) {
  const { session, isPreview, profile } = useAuth()
  const carrierId = profile?.id ?? ''
  const previewMode = session === null && (isPreview || carrierId === 'preview' || !isSupabaseConfigured)
  const [offer, setOffer] = useState<CarrierOffer | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [confirmWithdraw, setConfirmWithdraw] = useState(false)
  const [editing, setEditing] = useState(false)
  const [price, setPrice] = useState('')
  const [pickup, setPickup] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [priceError, setPriceError] = useState<string | null>(null)
  const [pickupError, setPickupError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const next = previewMode ? getPreviewCarrierOffer(offerId) : await getCarrierOffer(carrierId, offerId)
      setOffer(next)
      setLoadError(null)
    } catch (err) {
      setOffer(null)
      setLoadError(actionError(err))
    } finally {
      setLoading(false)
    }
  }, [carrierId, offerId, previewMode])

  useFocusEffect(
    useCallback(() => {
      setConfirmWithdraw(false)
      setEditing(false)
      setNotice(null)
      void load()
    }, [load]),
  )

  function beginEdit() {
    if (!offer || !canChangeOffer(offer.status)) {
      return
    }
    setConfirmWithdraw(false)
    setNotice(null)
    setFormError(null)
    setPriceError(null)
    setPickupError(null)
    setPrice(groupPrice(String(offer.priceSar)))
    setPickup(toRiyadhInput(offer.proposedPickupAt))
    setEditing(true)
  }

  async function save() {
    if (!offer || !canChangeOffer(offer.status) || saving) {
      return
    }
    const amount = parsePrice(price)
    const when = riyadhInputToDate(pickup)
    const nextPriceError = amount === null ? t('carrier.submitPriceError') : null
    const nextPickupError = !when
      ? t('carrier.submitPickupError')
      : when.getTime() < Date.now()
        ? t('carrier.submitPickupPast')
        : null
    setPriceError(nextPriceError)
    setPickupError(nextPickupError)
    setFormError(null)
    if (amount === null || !when || nextPickupError) {
      return
    }
    const edits = { priceSar: amount, proposedPickupAt: when.toISOString() }
    setSaving(true)
    try {
      const next = previewMode
        ? updatePreviewCarrierOffer(offerId, edits)
        : await updateCarrierOffer(carrierId, offerId, edits)
      if (!next) {
        setFormError(t('carrier.offerEditOnlyPending'))
        return
      }
      setOffer(next)
      setEditing(false)
      setNotice(t('carrier.offerUpdatedNotice'))
    } catch (err) {
      setFormError(actionError(err))
    } finally {
      setSaving(false)
    }
  }

  async function withdraw() {
    if (!offer || !canChangeOffer(offer.status) || saving) {
      return
    }
    setSaving(true)
    try {
      const next = previewMode ? withdrawPreviewCarrierOffer(offerId) : await withdrawCarrierOffer(carrierId, offerId)
      if (!next) {
        setConfirmWithdraw(false)
        setFormError(t('carrier.offerEditOnlyPending'))
        return
      }
      setOffer(next)
      setConfirmWithdraw(false)
      setEditing(false)
      setNotice(t('carrier.offerWithdrawnNotice'))
    } catch (err) {
      setConfirmWithdraw(false)
      setFormError(actionError(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading && !offer) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.petrol} />
      </View>
    )
  }

  if (loadError && !offer) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.offersErrorTitle')} message={loadError} />
        <Pressable accessibilityRole="button" onPress={() => void load()} style={styles.primaryButton}>
          <Text style={styles.primaryLabel}>{t('customer.retry')}</Text>
        </Pressable>
      </View>
    )
  }

  if (!offer) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.offerNotFoundTitle')} message={t('carrier.offerNotFoundMessage')} />
        <Pressable
          accessibilityRole="button"
          onPress={() => navigateBack('/carrier/my-offers')}
          style={styles.primaryButton}
        >
          <Text style={styles.primaryLabel}>{t('carrier.offersTitle')}</Text>
        </Pressable>
      </View>
    )
  }

  const pending = canChangeOffer(offer.status)
  const pickupDate = riyadhInputToDate(pickup)

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.mark}>
            <SymbolView
              name={{ ios: 'tag.fill', android: 'sell', web: 'sell' }}
              tintColor={colors.petrol}
              size={20}
            />
          </View>
          <View style={styles.copy}>
            <Text style={styles.requestId}>
              {t('carrier.offersRequestLabel')} {formatShipmentRef(offer.refNo) || t('common.emptyValue')}
            </Text>
            <Text style={styles.route}>
              {offer.pickupCity} {t('customer.routeArrow')} {offer.destinationCity}
            </Text>
          </View>
          <StatusBadge kind="offer" value={offer.status} />
        </View>

        {editing ? (
          <View style={styles.editFields}>
            <Text style={styles.lineLabel}>{t('carrier.submitPriceLabel')}</Text>
            <TextInput
              accessibilityLabel={t('carrier.submitPriceLabel')}
              value={price}
              onChangeText={(value) => {
                setPrice(groupPrice(value))
                setPriceError(null)
              }}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor="#8AA0A6"
              style={styles.input}
            />
            {priceError ? <Text style={styles.fieldError}>{priceError}</Text> : null}
            <Text style={styles.lineLabel}>{t('carrier.submitPickupLabel')}</Text>
            {Platform.OS === 'web' ? (
              <View style={styles.input}>
                {createElement('input', {
                  type: 'datetime-local',
                  value: pickup,
                  'aria-label': t('carrier.submitPickupLabel'),
                  onChange: (event: { target: { value: string } }) => {
                    setPickup(event.target.value)
                    setPickupError(null)
                  },
                  style: webDateStyle,
                })}
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('carrier.submitPickupLabel')}
                onPress={() => setPickerOpen(true)}
                style={styles.input}
              >
                <Text style={styles.inputText}>
                  {pickupDate ? formatDateTime(pickupDate) : t('carrier.submitPickupLabel')}
                </Text>
              </Pressable>
            )}
            {Platform.OS !== 'web' && pickerOpen ? (
              <DateTimePicker
                value={pickupDate ?? new Date()}
                mode="datetime"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
                accentColor={colors.petrol}
                themeVariant="light"
                locale="en_GB"
                timeZoneName="Asia/Riyadh"
                onValueChange={(_event, date) => {
                  if (!date) {
                    return
                  }
                  setPickup(toRiyadhInput(date.toISOString()))
                  setPickupError(null)
                  if (Platform.OS === 'android') {
                    setPickerOpen(false)
                  }
                }}
                onDismiss={() => setPickerOpen(false)}
              />
            ) : null}
            {pickupError ? <Text style={styles.fieldError}>{pickupError}</Text> : null}
          </View>
        ) : (
          <>
            <DetailLine label={t('carrier.offersPriceLabel')} value={formatSAR(offer.priceSar)} strong />
            <DetailLine label={t('carrier.offersProposedPickup')} value={formatDateTime(offer.proposedPickupAt)} />
          </>
        )}
        <DetailLine label={t('carrier.offersSubmittedAt')} value={formatDate(offer.createdAt)} />
        <DetailLine label={t('carrier.offersTripLabel')} value={`#${offer.tripId}`} />
        <DetailLine label={t('carrier.offersPickupCity')} value={offer.pickupCity} />
        <DetailLine label={t('carrier.offersDeliveryCity')} value={offer.destinationCity} />
      </View>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {formError ? <Text style={styles.fieldError}>{formError}</Text> : null}

      {pending && editing ? (
        <View style={styles.confirmCard}>
          <Text style={styles.confirmTitle}>{t('carrier.editOffer')}</Text>
          <Text style={styles.confirmBody}>{t('carrier.editOfferHint')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: saving }}
            disabled={saving}
            onPress={() => void save()}
            style={({ pressed }) => [styles.primaryButton, pressed && !saving ? styles.pressed : null, saving ? styles.disabled : null]}
          >
            {saving ? <ActivityIndicator color={colors.lime} /> : <Text style={styles.primaryLabel}>{t('carrier.saveOffer')}</Text>}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={() => {
              setEditing(false)
              setPriceError(null)
              setPickupError(null)
              setFormError(null)
            }}
            style={({ pressed }) => [styles.secondaryButton, pressed ? styles.pressed : null]}
          >
            <Text style={styles.secondaryLabel}>{t('carrier.cancelEdit')}</Text>
          </Pressable>
        </View>
      ) : null}

      {pending && !editing && !confirmWithdraw ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('carrier.editOffer')}
          onPress={beginEdit}
          style={({ pressed }) => [styles.primaryButton, pressed ? styles.pressed : null]}
        >
          <Text style={styles.primaryLabel}>{t('carrier.editOffer')}</Text>
        </Pressable>
      ) : null}

      {pending && !editing && !confirmWithdraw ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('carrier.withdrawOffer')}
          onPress={() => setConfirmWithdraw(true)}
          style={({ pressed }) => [styles.dangerButton, pressed ? styles.pressed : null]}
        >
          <Text style={styles.dangerLabel}>{t('carrier.withdrawOffer')}</Text>
        </Pressable>
      ) : null}

      {pending && confirmWithdraw ? (
        <View style={styles.confirmCard}>
          <Text style={styles.confirmTitle}>{t('carrier.withdrawOfferTitle')}</Text>
          <Text style={styles.confirmBody}>{t('carrier.withdrawOfferMessage')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: saving }}
            disabled={saving}
            onPress={() => void withdraw()}
            style={({ pressed }) => [styles.dangerButton, pressed && !saving ? styles.pressed : null, saving ? styles.disabled : null]}
          >
            {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.dangerLabel}>{t('carrier.confirmWithdraw')}</Text>}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirmWithdraw(false)}
            style={({ pressed }) => [styles.secondaryButton, pressed ? styles.pressed : null]}
          >
            <Text style={styles.secondaryLabel}>{t('carrier.cancelWithdraw')}</Text>
          </Pressable>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace('/carrier/my-offers')}
        style={({ pressed }) => [styles.secondaryButton, pressed ? styles.pressed : null]}
      >
        <Text style={styles.secondaryLabel}>{t('carrier.backToOffers')}</Text>
      </Pressable>
    </ScrollView>
  )
}

function DetailLine({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={[styles.lineValue, strong ? styles.lineStrong : null]}>{value}</Text>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  requestId: {
    color: colors.petrol,
    fontSize: 18,
    fontWeight: '700',
  },
  route: {
    color: '#5E7A80',
    fontSize: 14,
  },
  line: {
    gap: 2,
  },
  lineLabel: {
    color: '#5E7A80',
    fontSize: 13,
  },
  lineValue: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '600',
  },
  lineStrong: {
    fontSize: 20,
    fontWeight: '700',
  },
  notice: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '600',
  },
  confirmCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
  },
  confirmTitle: {
    color: colors.petrol,
    fontSize: 17,
    fontWeight: '700',
  },
  confirmBody: {
    color: '#5E7A80',
    fontSize: 14,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  primaryLabel: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: '700',
  },
  dangerButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.danger,
  },
  dangerLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryLabel: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.55,
  },
  editFields: {
    gap: spacing.sm,
  },
  input: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: colors.ice,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  inputText: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  fieldError: {
    color: colors.danger,
    fontSize: 13,
  },
})

const webDateStyle = {
  border: 'none',
  background: 'transparent',
  color: '#102D35',
  fontSize: 16,
  fontWeight: 700,
  fontFamily: 'inherit',
  width: '100%',
} as const
