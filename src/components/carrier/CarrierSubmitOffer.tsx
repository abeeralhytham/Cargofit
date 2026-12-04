import { t } from '@/lib/i18n'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import { useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { navigateBack } from '@/components/shared/BackButton'
import { createElement, useCallback, useEffect, useRef, useState, type ComponentProps, type ComponentRef } from 'react'
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
} from 'react-native'

import { DateOrTimeField } from '@/components/ui/DateOrTimeField'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  defaultPickup,
  fromPickerDate,
  groupPrice,
  parsePrice,
  riyadhInputToDate,
  toPickerValue,
} from '@/components/carrier/submit-offer-fields'
import { canSendOffer } from '@/lib/carrier-verification'
import { formatDate, formatDateTime, formatShipmentRef, formatTripLabel, formatVolume, formatWeight } from '@/lib/format'
import { createPreviewCarrierOffer } from '@/lib/preview-carrier-offers'
import { markPreviewOfferSent, previewOfferCase, type PreviewOfferCase } from '@/lib/preview-compatible'
import type { ShipmentPackage } from '@/lib/queries/packages'
import { insertCarrierOffer } from '@/lib/queries/offers'
import { getCompatibleRequestDetail, type CompatibleRequestDetail } from '@/lib/queries/trips'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type OfferCase = PreviewOfferCase

function plateFromVehicleLabel(label: string): string {
  const trimmed = label.trim()
  if (trimmed === '' || trimmed === t('carrier.vehicleUnavailable')) {
    return ''
  }
  const mark = ' · '
  const at = trimmed.lastIndexOf(mark)
  return at === -1 ? trimmed : trimmed.slice(at + mark.length).trim()
}

function packageVolume(item: ShipmentPackage): number {
  return (item.lengthCm * item.widthCm * item.heightCm * item.quantity) / 1_000_000
}

function parcelType(lines: ShipmentPackage[] | null): string {
  if (lines === null || lines.length === 0) {
    return t('common.emptyValue')
  }
  const names = [...new Set(lines.map((item) => item.description.trim()).filter((name) => name !== ''))]
  return names.length === 0 ? t('common.emptyValue') : names.join(', ')
}

function packageLabel(count: number): string {
  const amount = Math.round(count)
  return `${amount} ${amount === 1 ? t('customer.packageOne') : t('customer.packageMany')}`
}

function classifyDetail(detail: CompatibleRequestDetail | null): OfferCase {
  if (!detail?.trip) {
    return { status: 'incompatible' }
  }
  const overCapacity =
    detail.totalWeightKg > detail.trip.availableWeightKg || detail.totalVolumeM3 > detail.trip.availableVolumeM3
  if (overCapacity) {
    return { status: 'capacity', detail }
  }
  return { status: detail.offerSent ? 'sent' : 'open', detail }
}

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

function formatOfferPrice(amount: number): string {
  return `${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${t('common.currencySar')}`
}

export function CarrierSubmitOffer({ requestId, tripId }: { requestId: string; tripId: string }) {
  const { session, isPreview, profile } = useAuth()
  const carrierId = profile?.id
  const previewMode = session === null && (isPreview || carrierId === 'preview' || !isSupabaseConfigured)
  const verified = canSendOffer(profile)
  const [offerCase, setOfferCase] = useState<OfferCase | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [price, setPrice] = useState('')
  const [pickup, setPickup] = useState('')
  const [priceError, setPriceError] = useState<string | null>(null)
  const [pickupError, setPickupError] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [sent, setSent] = useState<{ price: number; pickupAt: string } | null>(null)
  const submittingRef = useRef(false)
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null)

  const load = useCallback(async () => {
    if (requestId.trim() === '' || tripId.trim() === '') {
      setOfferCase({ status: 'incompatible' })
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      if (previewMode) {
        const next = previewOfferCase(tripId, requestId)
        setOfferCase(next)
        setPickup((current) => (current !== '' || next.status === 'incompatible' ? current : defaultPickup(next.detail.preferredPickupDate)))
      } else {
        const detail = await getCompatibleRequestDetail(carrierId ?? '', tripId, requestId)
        const next = classifyDetail(detail)
        setOfferCase(next)
        setPickup((current) => (current !== '' || next.status === 'incompatible' ? current : defaultPickup(next.detail.preferredPickupDate)))
      }
      setError(null)
    } catch (err) {
      const message = err instanceof Error && err.message.trim() !== '' ? err.message : t('customer.requestsErrorMessage')
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [carrierId, previewMode, requestId, tripId])

  useFocusEffect(
    useCallback(() => {
      if (sent) {
        return
      }
      void load()
    }, [load, sent]),
  )

  async function submit() {
    if (!verified || !offerCase || offerCase.status === 'incompatible' || offerCase.status === 'sent' || submittingRef.current) {
      return
    }
    const amount = parsePrice(price)
    const when = riyadhInputToDate(pickup)
    const nextPriceError = amount === null ? t('carrier.submitPriceError') : null
    const nextPickupError = !when ? t('carrier.submitPickupError') : when.getTime() < Date.now() ? t('carrier.submitPickupPast') : null
    setPriceError(nextPriceError)
    setPickupError(nextPickupError)
    setSubmitError(null)
    if (amount === null || !when || nextPickupError) {
      return
    }
    if (offerCase.status === 'capacity') {
      return
    }
    const pickupAt = when.toISOString()
    submittingRef.current = true
    setSubmitting(true)
    let succeeded = false
    try {
      if (previewMode) {
        const result = markPreviewOfferSent(tripId, requestId)
        setOfferCase(result)
        if (result.status !== 'sent') {
          setSubmitError(t('carrier.submitFailed'))
          return
        }
        const created = createPreviewCarrierOffer({
          requestId: result.detail.requestId,
          refNo: result.detail.refNo,
          tripId,
          pickupCity: result.detail.pickupCity,
          destinationCity: result.detail.destinationCity,
          priceSar: amount,
          proposedPickupAt: pickupAt,
        })
        if (!created?.id) {
          setSubmitError(t('carrier.submitFailed'))
          return
        }
        setSent({ price: created.priceSar, pickupAt: created.proposedPickupAt })
        succeeded = true
        return
      }
      const created = await insertCarrierOffer(carrierId ?? '', {
        requestId,
        tripId,
        priceSar: amount,
        proposedPickupAt: pickupAt,
      })
      setSent({ price: created.priceSar, pickupAt: created.proposedPickupAt })
      succeeded = true
    } catch {
      if (!succeeded) {
        setSubmitError(t('carrier.submitFailed'))
      }
    } finally {
      if (!succeeded) {
        submittingRef.current = false
      }
      setSubmitting(false)
    }
  }

  useEffect(() => {
    if (!sent) {
      return
    }
    scrollRef.current?.scrollTo({ y: 0, animated: true })
  }, [sent])

  if (loading && offerCase === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.petrol} />
      </View>
    )
  }

  if (error && offerCase === null) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.browseErrorTitle')} message={error} />
        <Pressable accessibilityRole="button" onPress={() => void load()} style={styles.submitButton}>
          <Text style={styles.submitLabel}>{t('customer.retry')}</Text>
        </Pressable>
      </View>
    )
  }

  if (!offerCase || offerCase.status === 'incompatible') {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.submitIncompatibleTitle')} message={t('carrier.submitIncompatibleMessage')} />
      </View>
    )
  }

  const detail = offerCase.detail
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
  const weight = formatWeight(lineTotals?.weightKg ?? detail.totalWeightKg)
  const volume = formatVolume(lineTotals?.volumeM3 ?? detail.totalVolumeM3)
  const pickupDisplay = riyadhInputToDate(pickup)
  const blocked = !verified || offerCase.status === 'capacity'
  const showForm = sent === null && offerCase.status === 'open' && verified

  const submitted = sent !== null || offerCase.status === 'sent'

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.hint}>{t('carrier.submitOfferHint')}</Text>

      {submitted ? (
        <View style={styles.success}>
          <SymbolView name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }} tintColor={routeGreen} size={28} />
          <Text style={styles.successTitle}>{t('carrier.submitSuccessTitle')}</Text>
          <Text style={styles.successBody}>
            {sent
              ? `${formatOfferPrice(sent.price)} · ${formatDateTime(sent.pickupAt)}`
              : t('carrier.browseOfferSubmittedDetail')}
          </Text>
          <Text style={styles.successBody}>{t('carrier.submitSuccessMessage')}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigateBack('/carrier/browse')}
            style={styles.submitButton}
          >
            <Text style={styles.submitLabel}>{t('carrier.submitDone')}</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.cardTitle}>
            <SymbolView
              name={{ ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' }}
              tintColor={routeGreen}
              size={18}
            />
            <Text style={styles.cardHeading}>{t('carrier.submitShippingRequest')}</Text>
          </View>
          <View style={styles.idPill}>
            <Text style={styles.idPillLabel}>
              {t('carrier.submitReqPrefix')} {formatShipmentRef(detail.refNo) || t('common.emptyValue')}
            </Text>
          </View>
        </View>
        <SummaryLine
          icon={{ ios: 'mappin', android: 'location_on', web: 'location_on' }}
          value={`${detail.pickupCity} ${t('customer.routeArrow')} ${detail.destinationCity}`}
          wide
        />
        <View style={styles.summaryGrid}>
          <SummaryLine
            icon={{ ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' }}
            value={parcelType(lines)}
          />
          <SummaryLine
            icon={{ ios: 'square.stack.3d.up.fill', android: 'stacks', web: 'stacks' }}
            value={packageLabel(detail.packageCount)}
          />
          <SummaryLine icon={{ ios: 'scalemass', android: 'scale', web: 'scale' }} value={weight} />
          <SummaryLine icon={{ ios: 'cube.fill', android: 'view_in_ar', web: 'view_in_ar' }} value={volume} />
        </View>
      </View>

      {detail.trip ? (
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <View style={styles.cardTitle}>
              <SymbolView
                name={{ ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' }}
                tintColor={routeGreen}
                size={18}
              />
              <Text style={styles.cardHeading}>{t('carrier.submitSelectedTrip')}</Text>
            </View>
            <View style={styles.idPill}>
              <Text style={styles.idPillLabel}>
                {t('carrier.submitTripPrefix')}{' '}
                {formatTripLabel({
                  originCity: detail.trip.originCity,
                  destinationCity: detail.trip.destinationCity,
                  departureAt: detail.trip.departureAt,
                  plate: plateFromVehicleLabel(detail.trip.vehicleLabel),
                }) || t('common.emptyValue')}
              </Text>
            </View>
          </View>
          <View style={styles.summaryGrid}>
            <SummaryLine
              icon={{ ios: 'mappin', android: 'location_on', web: 'location_on' }}
              value={`${detail.trip.originCity} ${t('customer.routeArrow')} ${detail.trip.destinationCity}`}
            />
            <SummaryLine
              icon={{ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }}
              value={formatDate(detail.trip.departureAt)}
            />
          </View>
          <View style={styles.capacity}>
            <Text style={styles.capacityLabel}>{t('carrier.submitAvailableCapacity')}:</Text>
            <SummaryLine
              icon={{ ios: 'scalemass', android: 'scale', web: 'scale' }}
              value={formatWeight(detail.trip.availableWeightKg)}
              compact
            />
            <SummaryLine
              icon={{ ios: 'cube.fill', android: 'view_in_ar', web: 'view_in_ar' }}
              value={formatVolume(detail.trip.availableVolumeM3)}
              compact
            />
          </View>
        </View>
      ) : null}

      {!verified ? (
        <View style={styles.noticeWarn}>
          <Text style={styles.noticeTitle}>{t('carrier.offersLockedTitle')}</Text>
          <Text style={styles.noticeBody}>{t('carrier.offersLockedMessage')}</Text>
        </View>
      ) : null}

      {offerCase.status === 'capacity' ? (
        <View style={styles.noticeWarn}>
          <Text style={styles.noticeTitle}>{t('carrier.submitCapacityTitle')}</Text>
          <Text style={styles.noticeBody}>{t('carrier.submitCapacityMessage')}</Text>
        </View>
      ) : null}

      {showForm ? (
        <View style={styles.form}>
          <Text style={styles.formTitle}>{t('carrier.submitYourOffer')}</Text>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>
              {t('carrier.submitPriceLabel')} <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.priceBox}>
              <SymbolView name={{ ios: 'banknote', android: 'payments', web: 'payments' }} tintColor={routeGreen} size={18} />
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
                style={styles.priceInput}
              />
              <Text style={styles.currency}>{t('common.currencySar')}</Text>
            </View>
            {priceError ? <Text style={styles.fieldError}>{priceError}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>
              {t('carrier.submitPickupLabel')} <Text style={styles.required}>*</Text>
            </Text>
            {Platform.OS === 'web' ? (
              <View style={styles.priceBox}>
                <SymbolView name={{ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }} tintColor={routeGreen} size={18} />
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
              <Pressable accessibilityRole="button" accessibilityLabel={t('carrier.submitPickupLabel')} onPress={() => setPickerOpen(true)} style={styles.priceBox}>
                <SymbolView name={{ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }} tintColor={routeGreen} size={18} />
                <Text style={styles.pickupValue}>{pickupDisplay ? formatDateTime(pickupDisplay) : t('carrier.submitPickupLabel')}</Text>
              </Pressable>
            )}
            {Platform.OS === 'ios' && pickerOpen ? (
              <DateTimePicker
                value={toPickerValue(pickup)}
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
                  setPickup(fromPickerDate(date))
                  setPickupError(null)
                }}
                onDismiss={() => setPickerOpen(false)}
              />
            ) : null}
            {pickupError ? <Text style={styles.fieldError}>{pickupError}</Text> : null}
          </View>

          {offerCase.status === 'open' ? (
            <View style={styles.noticeFit}>
              <SymbolView name={{ ios: 'info.circle', android: 'info', web: 'info' }} tintColor={colors.petrol} size={16} />
              <Text style={styles.fitText}>{t('carrier.submitFits')}</Text>
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: blocked || submitting }}
            disabled={blocked || submitting}
            onPress={() => void submit()}
            style={({ pressed }) => [styles.submitButton, blocked ? styles.submitDisabled : null, pressed ? styles.pressed : null]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.lime} />
            ) : (
              <SymbolView name={{ ios: 'paperplane.fill', android: 'send', web: 'send' }} tintColor={colors.lime} size={16} />
            )}
            <Text style={styles.submitLabel}>{t('carrier.submitOfferTitle')}</Text>
          </Pressable>
          {submitError ? <Text style={styles.fieldError}>{submitError}</Text> : null}
        </View>
      ) : null}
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

function SummaryLine({
  icon,
  value,
  wide = false,
  compact = false,
}: {
  icon: ComponentProps<typeof SymbolView>['name']
  value: string
  wide?: boolean
  compact?: boolean
}) {
  return (
    <View style={[styles.summaryLine, wide || compact ? styles.summaryWide : styles.summaryCell]}>
      <SymbolView name={icon} tintColor={routeGreen} size={16} />
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  )
}

const routeGreen = '#129A63'

const webDateStyle = {
  flex: 1,
  border: 'none',
  background: 'transparent',
  color: '#102D35',
  fontSize: 16,
  fontWeight: 700,
  fontFamily: 'inherit',
  width: '100%',
  minWidth: 0,
} as const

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
  hint: {
    color: '#5E7A80',
    fontSize: 14,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  cardHeading: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  idPill: {
    backgroundColor: colors.ice,
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  idPillLabel: {
    color: '#5E7A80',
    fontSize: 12,
    fontWeight: '700',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.sm,
  },
  summaryLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryCell: {
    width: '50%',
    paddingRight: spacing.sm,
  },
  summaryWide: {
    width: 'auto',
    flexShrink: 1,
  },
  summaryValue: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  capacity: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#E7F8D8',
    borderRadius: 14,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm + spacing.xs,
  },
  capacityLabel: {
    color: colors.petrol,
    fontSize: 13,
    fontWeight: '700',
  },
  form: {
    gap: spacing.md,
  },
  formTitle: {
    color: colors.petrol,
    fontSize: 20,
    fontWeight: '700',
  },
  field: {
    gap: spacing.xs,
  },
  fieldLabel: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '700',
  },
  required: {
    color: colors.danger,
  },
  priceBox: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  priceInput: {
    flex: 1,
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
    paddingVertical: spacing.sm,
  } as TextStyle,
  currency: {
    color: '#8AA0A6',
    fontSize: 14,
    fontWeight: '700',
  },
  pickupValue: {
    flex: 1,
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
  fieldError: {
    color: colors.danger,
    fontSize: 13,
  },
  noticeFit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.ice,
    borderRadius: 16,
    padding: spacing.md,
  },
  fitText: {
    color: colors.petrol,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  noticeWarn: {
    backgroundColor: colors.banner,
    borderRadius: 16,
    padding: spacing.md,
    gap: 4,
  },
  noticeTitle: {
    color: colors.bannerText,
    fontSize: 15,
    fontWeight: '700',
  },
  noticeBody: {
    color: colors.bannerText,
    fontSize: 13,
  },
  success: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.md,
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  successTitle: {
    color: colors.petrol,
    fontSize: 20,
    fontWeight: '700',
  },
  successBody: {
    color: '#5E7A80',
    fontSize: 14,
  },
  submitButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.petrol,
    alignSelf: 'stretch',
  },
  submitDisabled: {
    opacity: 0.45,
  },
  submitLabel: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.92,
  },
})
