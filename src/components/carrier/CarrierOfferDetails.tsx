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
import { RouteMap } from '@/components/shared/RouteMap'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { DateOrTimeField } from '@/components/ui/DateOrTimeField'
import { EmptyState } from '@/components/ui/EmptyState'
import { groupPrice, parsePrice, riyadhInputToDate, toRiyadhInput } from '@/components/carrier/offer-details-fields'
import { formatDate, formatDateTime, formatSAR, formatShipmentRef, formatTripLabel } from '@/lib/format'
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

function pickupParts(value: string): { date: string; time: string } {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(value)
  return { date: match?.[1] ?? '', time: match?.[2] ?? '' }
}

/** Keep the stored `YYYY-MM-DDTHH:mm` Riyadh value. A new date keeps 10:00 until a time is chosen. */
function pickupWithPart(current: string, part: 'date' | 'time', next: string): string {
  const parts = pickupParts(current)
  const date = part === 'date' ? next : parts.date
  const time = part === 'time' ? next : parts.time !== '' ? parts.time : '10:00'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    return current
  }
  return `${date}T${time}`
}

function pickupDateLabel(date: string): string {
  if (date === '') {
    return ''
  }
  return formatDate(`${date}T12:00:00+03:00`)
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
              keyboardType={Platform.select({ ios: 'decimal-pad', android: 'numeric', default: 'decimal-pad' })}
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
            ) : Platform.OS === 'android' ? (
              <AndroidPickupFields
                pickup={pickup}
                onChange={(value) => {
                  setPickup(value)
                  setPickupError(null)
                }}
              />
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
            {Platform.OS === 'ios' && pickerOpen ? (
              <DateTimePicker
                value={pickupDate ?? new Date()}
                mode="datetime"
                display="spinner"
                presentation="inline"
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
        <DetailLine
          label={t('carrier.offersTripLabel')}
          value={
            formatTripLabel({
              originCity: offer.tripOriginCity,
              destinationCity: offer.tripDestinationCity,
              departureAt: offer.tripDepartureAt,
              plate: offer.tripPlate,
            }) || t('common.emptyValue')
          }
        />
        <DetailLine label={t('carrier.offersPickupCity')} value={offer.pickupCity} />
        <DetailLine label={t('carrier.offersDeliveryCity')} value={offer.destinationCity} />
      </View>

      <RouteMap pickupCity={offer.pickupCity} destinationCity={offer.destinationCity} />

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

function AndroidPickupFields({ pickup, onChange }: { pickup: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState<'date' | 'time' | null>(null)
  const { date, time } = pickupParts(pickup)

  return (
    <>
      <DateOrTimeField
        label={t('carrier.chooseDate')}
        mode="date"
        value={date}
        displayValue={pickupDateLabel(date)}
        placeholder={t('carrier.chooseDate')}
        open={open === 'date'}
        onOpen={() => setOpen(open === 'date' ? null : 'date')}
        onClose={() => setOpen(null)}
        onChange={(value) => onChange(pickupWithPart(pickup, 'date', value))}
        companionDate={date}
        companionTime={time}
      />
      <DateOrTimeField
        label={t('carrier.chooseTime')}
        mode="time"
        value={time}
        displayValue={time}
        placeholder={t('carrier.chooseTime')}
        open={open === 'time'}
        onOpen={() => setOpen(open === 'time' ? null : 'time')}
        onClose={() => setOpen(null)}
        onChange={(value) => onChange(pickupWithPart(pickup, 'time', value))}
        companionDate={date}
        companionTime={time}
      />
    </>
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
