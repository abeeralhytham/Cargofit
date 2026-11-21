import { requestErrorText, t } from '@/lib/i18n'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import { router } from 'expo-router'
import { useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SymbolView } from 'expo-symbols'

import { dashboardHref } from '@/components/auth/auth-role'
import { BackButton, navigateBack } from '@/components/shared/BackButton'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { TextField } from '@/components/ui/TextField'
import { formatDate, formatShipmentRef } from '@/lib/format'
import { createPreviewRequest } from '@/lib/preview-requests'
import {
  insertRequestPackages,
  listRequestPackages,
  validateNewPackage,
  type NewPackageInput,
} from '@/lib/queries/packages'
import { createCustomerRequest, riyadhToday, validateRequestEdits, type RequestEdits } from '@/lib/queries/requests'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { fontSize, text } from '@/theme/typography'

type PackageField = 'description' | 'lengthCm' | 'widthCm' | 'heightCm' | 'weightKg' | 'quantity'

type PackageDraft = {
  key: string
  description: string
  lengthCm: string
  widthCm: string
  heightCm: string
  weightKg: string
  quantity: string
}

type FieldErrors = {
  pickupAddress?: string
  pickupCity?: string
  destinationAddress?: string
  destinationCity?: string
  preferredPickupDate?: string
  packages?: string
  items: Record<string, Partial<Record<PackageField, string>>>
}

type IconName = {
  ios: 'mappin' | 'flag.fill' | 'calendar' | 'shippingbox.fill'
  android: 'location_on' | 'flag' | 'calendar_month' | 'inventory_2'
  web: 'location_on' | 'flag' | 'calendar_month' | 'inventory_2'
}

const ICONS = {
  pickup: { ios: 'mappin', android: 'location_on', web: 'location_on' },
  destination: { ios: 'flag.fill', android: 'flag', web: 'flag' },
  date: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  packages: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' },
} as const satisfies Record<string, IconName>

function emptyEdits(): RequestEdits {
  return {
    pickupAddress: '',
    pickupCity: '',
    destinationAddress: '',
    destinationCity: '',
    preferredPickupDate: '',
  }
}

function emptyPackage(key: string): PackageDraft {
  return {
    key,
    description: '',
    lengthCm: '',
    widthCm: '',
    heightCm: '',
    weightKg: '',
    quantity: '1',
  }
}

function blankErrors(): FieldErrors {
  return { items: {} }
}

function parsePositive(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function dateFromIso(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) {
    return null
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day, 12, 0, 0, 0)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }
  return date
}

function formatPickupDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseQuantity(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null
}

function applyRouteErrors(edits: RequestEdits, errors: FieldErrors) {
  const pickupAddress = edits.pickupAddress.trim()
  const pickupCity = edits.pickupCity.trim()
  const destinationAddress = edits.destinationAddress.trim()
  const destinationCity = edits.destinationCity.trim()
  const preferredPickupDate = edits.preferredPickupDate.trim()
  if (pickupAddress === '') {
    errors.pickupAddress = t('customer.fieldRequired')
  }
  if (pickupCity === '') {
    errors.pickupCity = t('customer.fieldRequired')
  }
  if (destinationAddress === '') {
    errors.destinationAddress = t('customer.fieldRequired')
  }
  if (destinationCity === '') {
    errors.destinationCity = t('customer.fieldRequired')
  }
  if (preferredPickupDate === '') {
    errors.preferredPickupDate = t('customer.fieldRequired')
  } else {
    const dateCode = validateRequestEdits({
      pickupAddress: 'pickup',
      pickupCity: 'origin',
      destinationAddress: 'destination',
      destinationCity: 'arrival',
      preferredPickupDate,
    })
    if (dateCode === 'invalid_date') {
      errors.preferredPickupDate = requestErrorText('invalid_date')
    }
  }
  if (pickupAddress !== '' && destinationAddress !== '' && pickupAddress.toLowerCase() === destinationAddress.toLowerCase()) {
    errors.destinationAddress = requestErrorText('same_address')
  }
}

function readPackage(draft: PackageDraft, errors: FieldErrors): NewPackageInput | null {
  const item: Partial<Record<PackageField, string>> = {}
  const description = draft.description.trim()
  const lengthCm = parsePositive(draft.lengthCm)
  const widthCm = parsePositive(draft.widthCm)
  const heightCm = parsePositive(draft.heightCm)
  const weightKg = parsePositive(draft.weightKg)
  const quantity = parseQuantity(draft.quantity)
  if (description === '') {
    item.description = t('customer.descriptionRequired')
  }
  if (lengthCm === null) {
    item.lengthCm = t('customer.lengthInvalid')
  }
  if (widthCm === null) {
    item.widthCm = t('customer.widthInvalid')
  }
  if (heightCm === null) {
    item.heightCm = t('customer.heightInvalid')
  }
  if (weightKg === null) {
    item.weightKg = t('customer.weightInvalid')
  }
  if (quantity === null) {
    item.quantity = t('customer.quantityInvalid')
  }
  if (description === '' || lengthCm === null || widthCm === null || heightCm === null || weightKg === null || quantity === null) {
    errors.items[draft.key] = item
    return null
  }
  const parsed = { description, lengthCm, widthCm, heightCm, weightKg, quantity }
  const code = validateNewPackage(parsed)
  if (code) {
    errors.items[draft.key] = { description: requestErrorText(code) }
    return null
  }
  return parsed
}

function hasErrors(errors: FieldErrors): boolean {
  if (
    errors.pickupAddress ||
    errors.pickupCity ||
    errors.destinationAddress ||
    errors.destinationCity ||
    errors.preferredPickupDate ||
    errors.packages
  ) {
    return true
  }
  return Object.values(errors.items).some((item) => Object.values(item).some((value) => value !== undefined && value !== ''))
}

function readForm(edits: RequestEdits, drafts: PackageDraft[], checkRoute: boolean) {
  const errors = blankErrors()
  if (checkRoute) {
    applyRouteErrors(edits, errors)
  }
  const packages: NewPackageInput[] = []
  if (drafts.length === 0) {
    errors.packages = t('customer.packagesRequired')
  }
  for (const draft of drafts) {
    const parsed = readPackage(draft, errors)
    if (parsed) {
      packages.push(parsed)
    }
  }
  const blocked = hasErrors(errors) || packages.length !== drafts.length
  return { errors, packages: blocked ? null : packages }
}

function submissionText(err: unknown): string {
  const raw = err instanceof Error ? err.message.trim() : ''
  return raw === '' ? t('customer.requestSaveFailed') : requestErrorText(raw)
}

function packageFailureText(err: unknown): string {
  const raw = err instanceof Error ? err.message.trim() : ''
  if (raw === '' || raw === 'packages_required' || raw.startsWith('package_')) {
    return t('customer.packagesSaveFailed')
  }
  return `${t('customer.packagesSaveFailed')} ${requestErrorText(raw)}`
}

async function packagesLanded(requestId: string, count: number): Promise<boolean> {
  try {
    const existing = await listRequestPackages(requestId)
    return count > 0 && existing.length === count
  } catch {
    return false
  }
}

export function CustomerNewRequest() {
  const { isPreview, profile } = useAuth()
  const customerId = profile?.id
  const keySeq = useRef(1)
  const savingRef = useRef(false)
  const pendingIdRef = useRef<string | null>(null)
  const pendingRefRef = useRef<number | null>(null)
  const [edits, setEdits] = useState<RequestEdits>(emptyEdits)
  const [packages, setPackages] = useState<PackageDraft[]>(() => [emptyPackage('pkg-0')])
  const [errors, setErrors] = useState<FieldErrors>(blankErrors)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null)
  const [pendingRef, setPendingRef] = useState<number | null>(null)
  const [postedId, setPostedId] = useState<string | null>(null)
  const [postedRef, setPostedRef] = useState<number | null>(null)
  const routeLocked = pendingRequestId !== null

  function changeRoute(key: keyof RequestEdits, value: string) {
    setEdits((current) => ({ ...current, [key]: value }))
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current))
  }

  function changePackage(key: string, field: PackageField, value: string) {
    setPackages((current) => current.map((item) => (item.key === key ? { ...item, [field]: value } : item)))
    setErrors((current) => {
      const itemErrors = current.items[key]
      if (!itemErrors?.[field]) {
        return current
      }
      return {
        ...current,
        items: { ...current.items, [key]: { ...itemErrors, [field]: undefined } },
      }
    })
  }

  function addPackage() {
    const key = `pkg-${keySeq.current}`
    keySeq.current += 1
    setPackages((current) => [...current, emptyPackage(key)])
    setErrors((current) => (current.packages ? { ...current, packages: undefined } : current))
  }

  function removePackage(key: string) {
    setPackages((current) => current.filter((item) => item.key !== key))
    setErrors((current) => {
      if (!current.items[key] && !current.packages) {
        return current
      }
      const items = { ...current.items }
      delete items[key]
      return { ...current, items, packages: undefined }
    })
  }

  function finish(id: string, refNo: number | null) {
    const key = `pkg-${keySeq.current}`
    keySeq.current += 1
    pendingIdRef.current = null
    pendingRefRef.current = null
    setPendingRequestId(null)
    setPendingRef(null)
    setPostedId(id)
    setPostedRef(refNo)
    setFormError(null)
    setErrors(blankErrors())
    setEdits(emptyEdits())
    setPackages([emptyPackage(key)])
  }

  function openRequest(id: string) {
    router.push({
      pathname: '/customer/requests/[id]',
      params: { id },
    })
  }

  async function save(nextEdits: RequestEdits, nextPackages: NewPackageInput[]) {
    setSaving(true)
    setFormError(null)
    try {
      if (isPreview || customerId === 'preview') {
        const created = createPreviewRequest(nextEdits, nextPackages)
        finish(created.id, created.refNo)
        return
      }
      if (!customerId || customerId.trim() === '') {
        setFormError(t('customer.requestSaveFailed'))
        return
      }
      let requestId = pendingIdRef.current
      let refNo = pendingRefRef.current
      if (!requestId) {
        const created = await createCustomerRequest(customerId, nextEdits)
        requestId = created.id
        refNo = created.refNo
        pendingIdRef.current = requestId
        pendingRefRef.current = refNo
        setPendingRequestId(requestId)
        setPendingRef(refNo)
      }
      try {
        await insertRequestPackages(requestId, nextPackages)
      } catch (err) {
        const landed = await packagesLanded(requestId, nextPackages.length)
        if (!landed) {
          setFormError(packageFailureText(err))
          return
        }
      }
      finish(requestId, refNo)
    } catch (err) {
      setFormError(submissionText(err))
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  function submit() {
    if (savingRef.current) {
      return
    }
    const result = readForm(edits, packages, pendingIdRef.current === null)
    setErrors(result.errors)
    if (!result.packages) {
      return
    }
    savingRef.current = true
    void save(edits, result.packages)
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.intro}>
        <View style={styles.titleRow}>
          <BackButton onPress={() => navigateBack(dashboardHref('customer'))} />
          <Text style={styles.title}>{t('customer.newRequestTitle')}</Text>
        </View>
        <Text style={styles.hint}>{t('customer.newRequestHint')}</Text>
      </View>

      <Card>
        <SectionTitle icon={ICONS.pickup} label={t('customer.pickupLabel')} />
        <TextField
          label={t('customer.pickupAddressLabel')}
          value={edits.pickupAddress}
          onChangeText={(value) => changeRoute('pickupAddress', value)}
          editable={!saving && !routeLocked}
          appearance="brand"
        />
        <FieldMessage message={errors.pickupAddress} />
        <TextField
          label={t('customer.pickupCityLabel')}
          value={edits.pickupCity}
          onChangeText={(value) => changeRoute('pickupCity', value)}
          autoCapitalize="words"
          editable={!saving && !routeLocked}
          appearance="brand"
        />
        <FieldMessage message={errors.pickupCity} />
      </Card>

      <Card>
        <SectionTitle icon={ICONS.destination} label={t('customer.destinationLabel')} />
        <TextField
          label={t('customer.destinationAddressLabel')}
          value={edits.destinationAddress}
          onChangeText={(value) => changeRoute('destinationAddress', value)}
          editable={!saving && !routeLocked}
          appearance="brand"
        />
        <FieldMessage message={errors.destinationAddress} />
        <TextField
          label={t('customer.destinationCityLabel')}
          value={edits.destinationCity}
          onChangeText={(value) => changeRoute('destinationCity', value)}
          autoCapitalize="words"
          editable={!saving && !routeLocked}
          appearance="brand"
        />
        <FieldMessage message={errors.destinationCity} />
      </Card>

      <Card>
        <SectionTitle icon={ICONS.date} label={t('customer.preferredPickupLabel')} />
        <PickupDateField
          value={edits.preferredPickupDate}
          onChange={(value) => changeRoute('preferredPickupDate', value)}
          disabled={saving || routeLocked}
          error={errors.preferredPickupDate}
        />
      </Card>

      <View style={styles.packageHeader}>
        <SectionTitle icon={ICONS.packages} label={t('customer.packagesTitle')} />
      </View>

      {packages.length === 0 ? (
        <Card>
          <EmptyState title={t('customer.noPackagesTitle')} message={t('customer.noPackagesMessage')} />
          <FieldMessage message={errors.packages} />
          <Button label={t('customer.addPackage')} variant="secondary" onPress={addPackage} disabled={saving} />
        </Card>
      ) : (
        packages.map((draft, index) => (
          <PackageCard
            key={draft.key}
            index={index}
            draft={draft}
            errors={errors.items[draft.key]}
            disabled={saving}
            onChange={(field, value) => changePackage(draft.key, field, value)}
            onRemove={() => removePackage(draft.key)}
          />
        ))
      )}

      {packages.length > 0 ? (
        <Button label={t('customer.addPackage')} variant="secondary" onPress={addPackage} disabled={saving} />
      ) : null}

      {postedId ? (
        <Card>
          <Text style={styles.note}>{t('customer.requestPosted')}</Text>
          <Text style={styles.requestId}>
            {t('customer.requestNumber')}: {formatShipmentRef(postedRef) || t('common.emptyValue')}
          </Text>
          <Button label={t('customer.viewPostedRequest')} variant="brand" onPress={() => openRequest(postedId)} disabled={saving} />
        </Card>
      ) : null}

      {pendingRequestId ? (
        <Text style={styles.note}>
          {t('customer.packagesRetryHint')} {t('customer.requestNumber')}: {formatShipmentRef(pendingRef) || t('common.emptyValue')}
        </Text>
      ) : null}
      {formError ? <Text style={text.error}>{formError}</Text> : null}
      {saving ? <ActivityIndicator color={colors.petrol} /> : null}
      <Button
        label={saving ? t('customer.savingRequest') : t('customer.submitRequest')}
        variant="brand"
        onPress={submit}
        disabled={saving}
      />
      {pendingRequestId ? (
        <Button
          label={t('customer.viewPostedRequest')}
          variant="secondary"
          onPress={() => openRequest(pendingRequestId)}
          disabled={saving}
        />
      ) : null}
    </ScrollView>
  )
}

function PackageCard({
  index,
  draft,
  errors,
  disabled,
  onChange,
  onRemove,
}: {
  index: number
  draft: PackageDraft
  errors?: Partial<Record<PackageField, string>>
  disabled: boolean
  onChange: (field: PackageField, value: string) => void
  onRemove: () => void
}) {
  return (
    <Card>
      <Text style={styles.section}>
        {t('customer.packageHeading')} {index + 1}
      </Text>
      <TextField
        label={t('customer.descriptionLabel')}
        value={draft.description}
        onChangeText={(value) => onChange('description', value)}
        editable={!disabled}
        appearance="brand"
      />
      <FieldMessage message={errors?.description} />
      <TextField
        label={t('customer.lengthLabel')}
        value={draft.lengthCm}
        onChangeText={(value) => onChange('lengthCm', value)}
        keyboardType="decimal-pad"
        editable={!disabled}
        appearance="brand"
      />
      <FieldMessage message={errors?.lengthCm} />
      <TextField
        label={t('customer.widthLabel')}
        value={draft.widthCm}
        onChangeText={(value) => onChange('widthCm', value)}
        keyboardType="decimal-pad"
        editable={!disabled}
        appearance="brand"
      />
      <FieldMessage message={errors?.widthCm} />
      <TextField
        label={t('customer.heightLabel')}
        value={draft.heightCm}
        onChangeText={(value) => onChange('heightCm', value)}
        keyboardType="decimal-pad"
        editable={!disabled}
        appearance="brand"
      />
      <FieldMessage message={errors?.heightCm} />
      <TextField
        label={t('customer.weightKgLabel')}
        value={draft.weightKg}
        onChangeText={(value) => onChange('weightKg', value)}
        keyboardType="decimal-pad"
        editable={!disabled}
        appearance="brand"
      />
      <FieldMessage message={errors?.weightKg} />
      <TextField
        label={t('customer.quantityLabel')}
        value={draft.quantity}
        onChangeText={(value) => onChange('quantity', value)}
        keyboardType="number-pad"
        editable={!disabled}
        appearance="brand"
      />
      <FieldMessage message={errors?.quantity} />
      <Button label={t('customer.removePackage')} variant="secondary" onPress={onRemove} disabled={disabled} />
    </Card>
  )
}

function PickupDateField({
  value,
  onChange,
  disabled,
  error,
}: {
  value: string
  onChange: (value: string) => void
  disabled: boolean
  error?: string
}) {
  const today = riyadhToday()
  const minimumDate = useMemo(() => dateFromIso(today) ?? new Date(), [today])
  const selected = dateFromIso(value) ?? minimumDate

  if (Platform.OS === 'web') {
    return (
      <>
        <TextField
          label={`${t('customer.preferredPickupLabel')} (${t('customer.dateHint')})`}
          value={value}
          onChangeText={onChange}
          autoCapitalize="none"
          editable={!disabled}
          appearance="brand"
        />
        <FieldMessage message={error} />
      </>
    )
  }

  return (
    <View pointerEvents={disabled ? 'none' : 'auto'} style={disabled ? styles.lockedDate : null}>
      <Text style={styles.hint}>{t('customer.datePickerHint')}</Text>
      <DateTimePicker
        value={selected}
        mode="date"
        display="inline"
        presentation="inline"
        minimumDate={minimumDate}
        accentColor={colors.petrol}
        themeVariant="light"
        locale="en_GB"
        disabled={disabled}
        onValueChange={(_event, date) => onChange(formatPickupDate(date))}
      />
      {dateFromIso(value) ? <Text style={styles.note}>{formatDate(value)}</Text> : null}
      <FieldMessage message={error} />
    </View>
  )
}

function SectionTitle({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.sectionRow}>
      <View style={styles.mark}>
        <SymbolView name={icon} tintColor={colors.petrol} size={16} />
      </View>
      <Text style={styles.section}>{label}</Text>
    </View>
  )
}

function FieldMessage({ message }: { message?: string }) {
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    color: colors.petrol,
    fontSize: fontSize.title,
    fontWeight: '700',
  },
  hint: {
    color: colors.textMuted,
    fontSize: fontSize.body,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
  },
  section: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  packageHeader: {
    marginTop: spacing.xs,
  },
  note: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '600',
  },
  lockedDate: {
    opacity: 0.6,
  },
  requestId: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
})
