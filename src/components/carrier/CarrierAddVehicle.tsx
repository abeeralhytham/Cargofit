import { t } from '@/lib/i18n'
import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { queueVehicleSavedNotice } from '@/components/carrier/CarrierVehicles'
import { TextField } from '@/components/ui/TextField'
import {
  createPreviewVehicle,
  validateVehicleInput,
  type VehicleFieldErrors,
  type VehicleInput,
} from '@/lib/preview-vehicles'
import { insertCarrierVehicle } from '@/lib/queries/vehicles'
import { parsePositiveAmount } from '@/lib/user-number'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { text } from '@/theme/typography'

const EMPTY: VehicleInput = {
  vehicleType: '',
  plateNumber: '',
  cargoLengthCm: '',
  cargoWidthCm: '',
  cargoHeightCm: '',
  maxPayloadKg: '',
}

export function CarrierAddVehicle() {
  const { isPreview, profile } = useAuth()
  const carrierId = profile?.id ?? ''
  const previewMode = isPreview || carrierId === 'preview' || !isSupabaseConfigured
  const [draft, setDraft] = useState<VehicleInput>(EMPTY)
  const [errors, setErrors] = useState<VehicleFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)

  function change<K extends keyof VehicleInput>(key: K, value: VehicleInput[K]) {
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

  async function save() {
    if (savingRef.current) {
      return
    }
    const nextErrors = validateVehicleInput(draft)
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) {
      return
    }
    savingRef.current = true
    setSaving(true)
    let succeeded = false
    try {
      if (previewMode) {
        createPreviewVehicle(draft)
      } else {
        const lengthCm = parsePositiveAmount(draft.cargoLengthCm)
        const widthCm = parsePositiveAmount(draft.cargoWidthCm)
        const heightCm = parsePositiveAmount(draft.cargoHeightCm)
        const payloadKg = parsePositiveAmount(draft.maxPayloadKg)
        if (lengthCm === null || widthCm === null || heightCm === null || payloadKg === null) {
          setFormError(t('carrier.vehicleSaveFailed'))
          return
        }
        const created = await insertCarrierVehicle(carrierId, {
          vehicleType: draft.vehicleType.trim(),
          plateNumber: draft.plateNumber.trim(),
          cargoLengthCm: lengthCm,
          cargoWidthCm: widthCm,
          cargoHeightCm: heightCm,
          maxPayloadKg: payloadKg,
        })
        if (!created.id) {
          setFormError(t('carrier.vehicleSaveFailed'))
          return
        }
      }
      queueVehicleSavedNotice()
      succeeded = true
      if (router.canGoBack()) {
        router.back()
      } else {
        router.replace('/carrier/my-vehicles')
      }
    } catch (err) {
      if (!succeeded) {
        console.error(err)
        const raw = err instanceof Error ? err.message : ''
        if (raw.includes('vehicles_plate_number_key')) {
          setErrors((current) => ({ ...current, plateNumber: t('carrier.plateDuplicate') }))
        } else {
          setFormError(t('common.actionFailed'))
        }
      }
    } finally {
      if (!succeeded) {
        savingRef.current = false
      }
      setSaving(false)
    }
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.intro}>
        <Text style={styles.title}>{t('carrier.addVehicleTitle')}</Text>
        <Text style={styles.hint}>{t('carrier.addVehicleHint')}</Text>
      </View>

      <View style={styles.card}>
        <TextField
          label={t('carrier.vehicleType')}
          value={draft.vehicleType}
          onChangeText={(value) => change('vehicleType', value)}
          appearance="brand"
        />
        <FieldError message={errors.vehicleType} />

        <TextField
          label={t('carrier.plateNumber')}
          value={draft.plateNumber}
          onChangeText={(value) => change('plateNumber', value)}
          autoCapitalize="characters"
          appearance="brand"
        />
        <FieldError message={errors.plateNumber} />

        <Text style={styles.section}>{t('carrier.cargoSpace')}</Text>
        <TextField
          label={t('carrier.cargoLength')}
          value={draft.cargoLengthCm}
          onChangeText={(value) => change('cargoLengthCm', value)}
          keyboardType="decimal-pad"
          appearance="brand"
        />
        <FieldError message={errors.cargoLengthCm} />
        <TextField
          label={t('carrier.cargoWidth')}
          value={draft.cargoWidthCm}
          onChangeText={(value) => change('cargoWidthCm', value)}
          keyboardType="decimal-pad"
          appearance="brand"
        />
        <FieldError message={errors.cargoWidthCm} />
        <TextField
          label={t('carrier.cargoHeight')}
          value={draft.cargoHeightCm}
          onChangeText={(value) => change('cargoHeightCm', value)}
          keyboardType="decimal-pad"
          appearance="brand"
        />
        <FieldError message={errors.cargoHeightCm} />

        <TextField
          label={t('carrier.maxPayload')}
          value={draft.maxPayloadKg}
          onChangeText={(value) => change('maxPayloadKg', value)}
          keyboardType="decimal-pad"
          appearance="brand"
        />
        <FieldError message={errors.maxPayloadKg} />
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
        {saving ? <ActivityIndicator color={colors.lime} /> : <Text style={styles.saveLabel}>{t('carrier.saveVehicle')}</Text>}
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
  section: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
    marginTop: spacing.xs,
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
