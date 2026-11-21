import { t } from '@/lib/i18n'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import { router, useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { createElement, useCallback, useId, useState } from 'react'
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { queueTripSavedNotice } from '@/components/carrier/CarrierTrips'
import { TextField } from '@/components/ui/TextField'
import { formatDate } from '@/lib/format'
import {
  createPreviewTrip,
  validateTripInput,
  vehicleOptionLabel,
  type TripFieldErrors,
  type TripInput,
} from '@/lib/preview-trips'
import { listPreviewVehicles, type PreviewVehicle } from '@/lib/preview-vehicles'
import { insertCarrierTrip } from '@/lib/queries/trips'
import { listCarrierVehicles } from '@/lib/queries/vehicles'
import { saudiCities } from '@/lib/saudi-cities'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { text } from '@/theme/typography'

const EMPTY: TripInput = {
  vehicleId: '',
  originCity: '',
  destinationCity: '',
  departureAt: '',
  arrivalAt: '',
  availableWeightKg: '',
  availableVolumeM3: '',
  matchingRadiusKm: '100',
}

type ScheduleParts = {
  departureDate: string
  departureTime: string
  arrivalDate: string
  arrivalTime: string
}

const EMPTY_SCHEDULE: ScheduleParts = {
  departureDate: '',
  departureTime: '',
  arrivalDate: '',
  arrivalTime: '',
}

type PickerKind = 'departureDate' | 'departureTime' | 'arrivalDate' | 'arrivalTime'

function combineDateTime(date: string, time: string): string {
  if (date.trim() === '' || time.trim() === '') {
    return ''
  }
  return `${date.trim()} ${time.trim()}`
}

function displayDate(value: string): string {
  if (value.trim() === '') {
    return ''
  }
  return formatDate(`${value.trim()}T12:00:00+03:00`)
}

function parsePartToDate(date: string, time: string, mode: 'date' | 'time'): Date {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '2026-01-01'
  const safeTime = /^\d{2}:\d{2}$/.test(time) ? time : mode === 'time' ? '09:00' : '12:00'
  const parsed = new Date(`${safeDate}T${safeTime}:00+03:00`)
  if (Number.isNaN(parsed.getTime())) {
    return new Date()
  }
  return parsed
}

function formatPickedDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  return `${read('year')}-${read('month')}-${read('day')}`
}

function formatPickedTime(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date)
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  return `${read('hour')}:${read('minute')}`
}

export function CarrierAddTrip() {
  const { isPreview, profile } = useAuth()
  const carrierId = profile?.id ?? ''
  const previewMode = isPreview || carrierId === 'preview' || !isSupabaseConfigured
  const [vehicles, setVehicles] = useState<PreviewVehicle[] | null>(null)
  const [vehicleError, setVehicleError] = useState<string | null>(null)
  const [draft, setDraft] = useState<TripInput>(EMPTY)
  const [schedule, setSchedule] = useState<ScheduleParts>(EMPTY_SCHEDULE)
  const [errors, setErrors] = useState<TripFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [openMenu, setOpenMenu] = useState<'vehicle' | 'origin' | 'destination' | null>(null)
  const [openPicker, setOpenPicker] = useState<PickerKind | null>(null)
  const [saving, setSaving] = useState(false)

  const loadVehicles = useCallback(async () => {
    setVehicleError(null)
    setVehicles(null)
    try {
      const next = previewMode ? listPreviewVehicles() : await listCarrierVehicles(carrierId)
      setVehicles(next)
    } catch {
      setVehicles([])
      setVehicleError(t('carrier.vehiclesErrorMessage'))
    }
  }, [carrierId, previewMode])

  useFocusEffect(
    useCallback(() => {
      void loadVehicles()
    }, [loadVehicles]),
  )

  function change<K extends keyof TripInput>(key: K, value: TripInput[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!current[key]) {
        return current
      }
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function setSchedulePart(key: keyof ScheduleParts, value: string) {
    setSchedule((current) => {
      const next = { ...current, [key]: value }
      if (key === 'departureDate' || key === 'departureTime') {
        change('departureAt', combineDateTime(next.departureDate, next.departureTime))
      } else {
        change('arrivalAt', combineDateTime(next.arrivalDate, next.arrivalTime))
      }
      return next
    })
  }

  async function save() {
    if (saving) {
      return
    }
    const nextErrors = previewMode
      ? validateTripInput(draft)
      : validateTripInput(
          draft,
          (vehicles ?? []).map((vehicle) => vehicle.id),
        )
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) {
      return
    }
    setSaving(true)
    try {
      if (previewMode) {
        createPreviewTrip(draft)
      } else {
        const created = await insertCarrierTrip(carrierId, {
          vehicleId: draft.vehicleId.trim(),
          originCity: draft.originCity.trim(),
          destinationCity: draft.destinationCity.trim(),
          departureAt: schedule.departureDate,
          arrivalAt: schedule.arrivalDate,
          availableWeightKg: Number(draft.availableWeightKg),
          availableVolumeM3: Number(draft.availableVolumeM3),
        })
        if (!created.id) {
          setFormError(t('carrier.tripSaveFailed'))
          return
        }
      }
      queueTripSavedNotice()
      if (router.canGoBack()) {
        router.back()
      } else {
        router.replace('/carrier/my-trips')
      }
    } catch {
      setFormError(t('carrier.tripSaveFailed'))
    } finally {
      setSaving(false)
    }
  }

  if (vehicles === null && vehicleError === null) {
    return (
      <View style={styles.emptyWrap}>
        <ActivityIndicator color={colors.petrol} />
        <Text style={styles.hint}>{t('carrier.vehiclesLoading')}</Text>
      </View>
    )
  }

  if (vehicleError) {
    return (
      <View style={styles.emptyWrap}>
        <View style={styles.card}>
          <Text style={styles.title}>{t('carrier.vehiclesErrorTitle')}</Text>
          <Text style={styles.hint}>{vehicleError}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void loadVehicles()}
            style={({ pressed }) => [styles.save, pressed ? styles.pressed : null]}
          >
            <Text style={styles.saveLabel}>{t('customer.retry')}</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  if (!vehicles || vehicles.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <View style={styles.card}>
          <Text style={styles.title}>{t('carrier.noVehicleForTripTitle')}</Text>
          <Text style={styles.hint}>{t('carrier.noVehicleForTripMessage')}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/carrier/my-vehicles')}
            style={({ pressed }) => [styles.save, pressed ? styles.pressed : null]}
          >
            <Text style={styles.saveLabel}>{t('carrier.goToVehicles')}</Text>
          </Pressable>
        </View>
      </View>
    )
  }

  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === draft.vehicleId) ?? null

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.intro}>
        <Text style={styles.title}>{t('carrier.addTripTitle')}</Text>
        <Text style={styles.hint}>{t('carrier.addTripHint')}</Text>
      </View>

      <View style={styles.card}>
        <SelectField
          label={t('carrier.vehicleLabel')}
          value={selectedVehicle ? vehicleOptionLabel(selectedVehicle) : ''}
          placeholder={t('carrier.chooseVehicle')}
          open={openMenu === 'vehicle'}
          onToggle={() => {
            setOpenPicker(null)
            setOpenMenu(openMenu === 'vehicle' ? null : 'vehicle')
          }}
          options={vehicles.map((vehicle) => ({
            key: vehicle.id,
            label: vehicleOptionLabel(vehicle),
          }))}
          onSelect={(key) => {
            change('vehicleId', key)
            setOpenMenu(null)
          }}
        />
        <FieldError message={errors.vehicleId} />

        <SelectField
          label={t('carrier.originCity')}
          value={draft.originCity}
          placeholder={t('carrier.chooseCity')}
          open={openMenu === 'origin'}
          onToggle={() => {
            setOpenPicker(null)
            setOpenMenu(openMenu === 'origin' ? null : 'origin')
          }}
          options={saudiCities.map((city) => ({ key: city, label: city }))}
          onSelect={(key) => {
            change('originCity', key)
            setOpenMenu(null)
          }}
        />
        <FieldError message={errors.originCity} />

        <SelectField
          label={t('carrier.destinationCity')}
          value={draft.destinationCity}
          placeholder={t('carrier.chooseCity')}
          open={openMenu === 'destination'}
          onToggle={() => {
            setOpenPicker(null)
            setOpenMenu(openMenu === 'destination' ? null : 'destination')
          }}
          options={saudiCities.map((city) => ({ key: city, label: city }))}
          onSelect={(key) => {
            change('destinationCity', key)
            setOpenMenu(null)
          }}
        />
        <FieldError message={errors.destinationCity} />

        <DateOrTimeField
          label={t('carrier.departureDate')}
          mode="date"
          value={schedule.departureDate}
          displayValue={displayDate(schedule.departureDate)}
          placeholder={t('carrier.chooseDate')}
          open={openPicker === 'departureDate'}
          onOpen={() => {
            setOpenMenu(null)
            setOpenPicker(openPicker === 'departureDate' ? null : 'departureDate')
          }}
          onClose={() => setOpenPicker(null)}
          onChange={(value) => setSchedulePart('departureDate', value)}
          companionDate={schedule.departureDate}
          companionTime={schedule.departureTime}
        />
        <FieldError message={errors.departureAt} />

        <DateOrTimeField
          label={t('carrier.departureTime')}
          mode="time"
          value={schedule.departureTime}
          displayValue={schedule.departureTime}
          placeholder={t('carrier.chooseTime')}
          open={openPicker === 'departureTime'}
          onOpen={() => {
            setOpenMenu(null)
            setOpenPicker(openPicker === 'departureTime' ? null : 'departureTime')
          }}
          onClose={() => setOpenPicker(null)}
          onChange={(value) => setSchedulePart('departureTime', value)}
          companionDate={schedule.departureDate}
          companionTime={schedule.departureTime}
        />

        <DateOrTimeField
          label={t('carrier.arrivalDate')}
          mode="date"
          value={schedule.arrivalDate}
          displayValue={displayDate(schedule.arrivalDate)}
          placeholder={t('carrier.chooseDate')}
          open={openPicker === 'arrivalDate'}
          onOpen={() => {
            setOpenMenu(null)
            setOpenPicker(openPicker === 'arrivalDate' ? null : 'arrivalDate')
          }}
          onClose={() => setOpenPicker(null)}
          onChange={(value) => setSchedulePart('arrivalDate', value)}
          companionDate={schedule.arrivalDate}
          companionTime={schedule.arrivalTime}
        />
        <FieldError message={errors.arrivalAt} />

        <DateOrTimeField
          label={t('carrier.arrivalTime')}
          mode="time"
          value={schedule.arrivalTime}
          displayValue={schedule.arrivalTime}
          placeholder={t('carrier.chooseTime')}
          open={openPicker === 'arrivalTime'}
          onOpen={() => {
            setOpenMenu(null)
            setOpenPicker(openPicker === 'arrivalTime' ? null : 'arrivalTime')
          }}
          onClose={() => setOpenPicker(null)}
          onChange={(value) => setSchedulePart('arrivalTime', value)}
          companionDate={schedule.arrivalDate}
          companionTime={schedule.arrivalTime}
        />

        <TextField
          label={t('carrier.availableWeight')}
          value={draft.availableWeightKg}
          onChangeText={(value) => change('availableWeightKg', value)}
          keyboardType="decimal-pad"
          appearance="brand"
        />
        <FieldError message={errors.availableWeightKg} />

        <TextField
          label={t('carrier.availableVolume')}
          value={draft.availableVolumeM3}
          onChangeText={(value) => change('availableVolumeM3', value)}
          keyboardType="decimal-pad"
          appearance="brand"
        />
        <FieldError message={errors.availableVolumeM3} />

        {previewMode ? (
          <>
            <TextField
              label={t('carrier.matchingRadius')}
              value={draft.matchingRadiusKm}
              onChangeText={(value) => change('matchingRadiusKm', value)}
              keyboardType="decimal-pad"
              appearance="brand"
            />
            <FieldError message={errors.matchingRadiusKm} />
          </>
        ) : null}
      </View>

      {formError ? <Text style={text.error}>{formError}</Text> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: saving }}
        disabled={saving}
        onPress={() => void save()}
        style={({ pressed }) => [
          styles.save,
          pressed && !saving ? styles.pressed : null,
          saving ? styles.disabled : null,
        ]}
      >
        {saving ? <ActivityIndicator color={colors.lime} /> : <Text style={styles.saveLabel}>{t('carrier.saveTrip')}</Text>}
      </Pressable>
    </ScrollView>
  )
}

function DateOrTimeField({
  label,
  mode,
  value,
  displayValue,
  placeholder,
  open,
  onOpen,
  onClose,
  onChange,
  companionDate,
  companionTime,
}: {
  label: string
  mode: 'date' | 'time'
  value: string
  displayValue: string
  placeholder: string
  open: boolean
  onOpen: () => void
  onClose: () => void
  onChange: (value: string) => void
  companionDate: string
  companionTime: string
}) {
  const inputId = useId()
  const selected = parsePartToDate(companionDate, companionTime, mode)
  const icon =
    mode === 'date'
      ? ({ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' } as const)
      : ({ ios: 'clock', android: 'schedule', web: 'schedule' } as const)

  function openWebPicker() {
    if (typeof document === 'undefined') {
      return
    }
    const node = document.getElementById(inputId) as HTMLInputElement | null
    if (!node) {
      return
    }
    if (typeof node.showPicker === 'function') {
      try {
        node.showPicker()
        return
      } catch {
        // Fall through to click().
      }
    }
    node.click()
  }

  return (
    <View style={styles.selectWrap}>
      <Text style={styles.selectLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          if (Platform.OS === 'web') {
            openWebPicker()
            return
          }
          onOpen()
        }}
        style={styles.selectButton}
      >
        <Text style={displayValue ? styles.selectValue : styles.selectPlaceholder}>
          {displayValue || placeholder}
        </Text>
        <SymbolView name={icon} tintColor={colors.petrol} size={18} />
      </Pressable>

      {Platform.OS === 'web'
        ? createElement('input', {
            id: inputId,
            type: mode,
            value: value || '',
            onChange: (event: { target: { value: string } }) => {
              onChange(event.target.value)
            },
            style: {
              position: 'absolute',
              opacity: 0,
              pointerEvents: 'none',
              width: 1,
              height: 1,
              border: 0,
              padding: 0,
              margin: 0,
            },
            'aria-hidden': true,
            tabIndex: -1,
          })
        : null}

      {Platform.OS !== 'web' && open ? (
        <View style={styles.pickerPanel}>
          <DateTimePicker
            value={selected}
            mode={mode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
            is24Hour
            accentColor={colors.petrol}
            themeVariant="light"
            locale="en_GB"
            timeZoneName="Asia/Riyadh"
            onValueChange={(_event, date) => {
              if (!date) {
                return
              }
              onChange(mode === 'date' ? formatPickedDate(date) : formatPickedTime(date))
              if (Platform.OS === 'android') {
                onClose()
              }
            }}
            onDismiss={onClose}
          />
          {Platform.OS === 'ios' ? (
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.pickerDone, pressed ? styles.pressed : null]}
            >
              <Text style={styles.pickerDoneLabel}>{t('common.done')}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

function SelectField({
  label,
  value,
  placeholder,
  open,
  onToggle,
  options,
  onSelect,
}: {
  label: string
  value: string
  placeholder: string
  open: boolean
  onToggle: () => void
  options: { key: string; label: string }[]
  onSelect: (key: string) => void
}) {
  return (
    <View style={styles.selectWrap}>
      <Text style={styles.selectLabel}>{label}</Text>
      <Pressable accessibilityRole="button" onPress={onToggle} style={styles.selectButton}>
        <Text style={value ? styles.selectValue : styles.selectPlaceholder}>{value || placeholder}</Text>
        <SymbolView
          name={{ ios: 'chevron.down', android: 'arrow_drop_down', web: 'arrow_drop_down' }}
          tintColor={colors.petrol}
          size={18}
        />
      </Pressable>
      {open ? (
        <View style={styles.menu}>
          {options.map((option) => (
            <Pressable
              key={option.key}
              accessibilityRole="button"
              onPress={() => onSelect(option.key)}
              style={({ pressed }) => [styles.menuItem, pressed ? styles.pressed : null]}
            >
              <Text style={styles.menuLabel}>{option.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null
  }
  return <Text style={text.error}>{message}</Text>
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  intro: {
    gap: spacing.xs,
  },
  title: {
    color: colors.petrol,
    fontSize: 28,
    fontWeight: '700',
  },
  hint: {
    color: '#5E7A80',
    fontSize: 14,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
  },
  selectWrap: {
    gap: spacing.xs,
    zIndex: 2,
  },
  selectLabel: {
    color: colors.petrol,
    fontSize: 13,
    fontWeight: '600',
  },
  selectButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.ice,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  selectValue: {
    color: colors.petrol,
    fontSize: 16,
    flex: 1,
  },
  selectPlaceholder: {
    color: colors.textMuted,
    fontSize: 16,
    flex: 1,
  },
  menu: {
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#D5E6EA',
    overflow: 'hidden',
    maxHeight: 220,
  },
  menuItem: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  menuLabel: {
    color: colors.petrol,
    fontSize: 15,
  },
  pickerPanel: {
    borderRadius: 16,
    backgroundColor: colors.ice,
    borderWidth: 1,
    borderColor: '#D5E6EA',
    padding: spacing.sm,
    gap: spacing.sm,
    overflow: 'hidden',
  },
  pickerDone: {
    alignSelf: 'flex-end',
    minHeight: 36,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  pickerDoneLabel: {
    color: colors.ice,
    fontSize: 14,
    fontWeight: '700',
  },
  save: {
    minHeight: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  saveLabel: {
    color: colors.ice,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.6,
  },
})
