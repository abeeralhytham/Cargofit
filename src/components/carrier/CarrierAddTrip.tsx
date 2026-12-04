import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { queueTripSavedNotice } from '@/components/carrier/CarrierTrips'
import { DateOrTimeField } from '@/components/ui/DateOrTimeField'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { combineDateTime } from '@/lib/carrier-trip-schedule'
import { formatDate } from '@/lib/format'
import {
  createPreviewTrip,
  parsePositive,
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

function displayDate(value: string): string {
  if (value.trim() === '') {
    return ''
  }
  return formatDate(`${value.trim()}T12:00:00+03:00`)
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
    const fleet = vehicles ?? []
    const selected = fleet.find((vehicle) => vehicle.id === draft.vehicleId) ?? null
    const nextErrors = validateTripInput(
      draft,
      fleet.map((vehicle) => vehicle.id),
      selected,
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
        const availableWeightKg = parsePositive(draft.availableWeightKg)
        const availableVolumeM3 = parsePositive(draft.availableVolumeM3)
        if (availableWeightKg === null || availableVolumeM3 === null) {
          setFormError(t('carrier.tripSaveFailed'))
          return
        }
        const created = await insertCarrierTrip(carrierId, {
          vehicleId: draft.vehicleId.trim(),
          originCity: draft.originCity.trim(),
          destinationCity: draft.destinationCity.trim(),
          departureAt: schedule.departureDate,
          arrivalAt: schedule.arrivalDate,
          availableWeightKg,
          availableVolumeM3,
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
    } catch (err) {
      console.error(err)
      const raw = err instanceof Error ? err.message : ''
      if (raw.includes('Available weight exceeds the vehicle payload')) {
        setErrors((current) => ({ ...current, availableWeightKg: t('carrier.tripCapacityTooLarge') }))
      } else if (raw.includes('Available volume exceeds the vehicle cargo space')) {
        setErrors((current) => ({ ...current, availableVolumeM3: t('carrier.tripCapacityTooLarge') }))
      } else {
        setFormError(t('common.actionFailed'))
      }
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
