import { requestErrorText, t } from '@/lib/i18n'
import { router } from 'expo-router'
import { useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SymbolView } from 'expo-symbols'

import { dashboardHref } from '@/components/auth/auth-role'
import { BackButton, navigateBack } from '@/components/shared/BackButton'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { DateOrTimeField } from '@/components/ui/DateOrTimeField'
import { EmptyState } from '@/components/ui/EmptyState'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import {
  blankErrors,
  emptyEdits,
  emptyPackage,
  readForm,
  type FieldErrors,
  type PackageDraft,
  type PackageField,
} from '@/lib/customer-new-request-form'
import { formatDate, formatShipmentRef } from '@/lib/format'
import { saudiCities } from '@/lib/saudi-cities'
import { createPreviewRequest } from '@/lib/preview-requests'
import {
  insertRequestPackages,
  listRequestPackages,
  type NewPackageInput,
} from '@/lib/queries/packages'
import { createCustomerRequest, riyadhToday, type RequestEdits } from '@/lib/queries/requests'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { fontSize, text } from '@/theme/typography'

type IconName = {
  ios: 'mappin' | 'flag.fill' | 'calendar' | 'shippingbox.fill'
  android: 'location_on' | 'flag' | 'calendar_month' | 'inventory_2'
  web: 'location_on' | 'flag' | 'calendar_month' | 'inventory_2'
}

function displayIsoDate(value: string): string {
  if (value.trim() === '') {
    return ''
  }
  return formatDate(`${value.trim()}T12:00:00+03:00`)
}

const ICONS = {
  pickup: { ios: 'mappin', android: 'location_on', web: 'location_on' },
  destination: { ios: 'flag.fill', android: 'flag', web: 'flag' },
  date: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  packages: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' },
} as const satisfies Record<string, IconName>

function submissionText(err: unknown): string {
  const raw = err instanceof Error ? err.message.trim() : ''
  return raw === '' ? t('customer.requestSaveFailed') : requestErrorText(raw)
}

function packageFailureText(err: unknown): string {
  const raw = err instanceof Error ? err.message.trim() : ''
  if (raw === '' || raw === 'packages_required' || raw.startsWith('package_')) {
    return t('customer.packagesSaveFailed')
  }
  return requestErrorText(raw)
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
  const [openCity, setOpenCity] = useState<'pickup' | 'destination' | null>(null)
  const [dateOpen, setDateOpen] = useState(false)
  const today = riyadhToday()
  const minimumPickupDate = useMemo(() => new Date(`${today}T12:00:00+03:00`), [today])
  const fieldsLocked = saving || routeLocked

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
          console.error(err)
          setFormError(packageFailureText(err))
          return
        }
      }
      finish(requestId, refNo)
    } catch (err) {
      console.error(err)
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
        <SelectField
          label={t('customer.pickupCityLabel')}
          value={edits.pickupCity}
          placeholder={t('carrier.chooseCity')}
          open={openCity === 'pickup'}
          disabled={fieldsLocked}
          onToggle={() => {
            setDateOpen(false)
            setOpenCity(openCity === 'pickup' ? null : 'pickup')
          }}
          options={saudiCities.map((city) => ({ key: city, label: city }))}
          onSelect={(key) => {
            changeRoute('pickupCity', key)
            setOpenCity(null)
          }}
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
        <SelectField
          label={t('customer.destinationCityLabel')}
          value={edits.destinationCity}
          placeholder={t('carrier.chooseCity')}
          open={openCity === 'destination'}
          disabled={fieldsLocked}
          onToggle={() => {
            setDateOpen(false)
            setOpenCity(openCity === 'destination' ? null : 'destination')
          }}
          options={saudiCities.map((city) => ({ key: city, label: city }))}
          onSelect={(key) => {
            changeRoute('destinationCity', key)
            setOpenCity(null)
          }}
        />
        <FieldMessage message={errors.destinationCity} />
      </Card>

      <Card>
        <SectionTitle icon={ICONS.date} label={t('customer.preferredPickupLabel')} />
        <DateOrTimeField
          label={`${t('customer.preferredPickupLabel')} (${t('customer.dateHint')})`}
          mode="date"
          value={edits.preferredPickupDate}
          displayValue={displayIsoDate(edits.preferredPickupDate)}
          placeholder={t('carrier.chooseDate')}
          open={dateOpen}
          disabled={fieldsLocked}
          minimumDate={minimumPickupDate}
          onOpen={() => {
            setOpenCity(null)
            setDateOpen((current) => !current)
          }}
          onClose={() => setDateOpen(false)}
          onChange={(value) => changeRoute('preferredPickupDate', value)}
          companionDate={edits.preferredPickupDate}
          companionTime=""
        />
        <FieldMessage message={errors.preferredPickupDate} />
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

const decimalKeyboard = Platform.select({
  ios: 'decimal-pad',
  android: 'numeric',
  default: 'decimal-pad',
} as const)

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
        keyboardType={decimalKeyboard}
        editable={!disabled}
        appearance="brand"
      />
      <FieldMessage message={errors?.lengthCm} />
      <TextField
        label={t('customer.widthLabel')}
        value={draft.widthCm}
        onChangeText={(value) => onChange('widthCm', value)}
        keyboardType={decimalKeyboard}
        editable={!disabled}
        appearance="brand"
      />
      <FieldMessage message={errors?.widthCm} />
      <TextField
        label={t('customer.heightLabel')}
        value={draft.heightCm}
        onChangeText={(value) => onChange('heightCm', value)}
        keyboardType={decimalKeyboard}
        editable={!disabled}
        appearance="brand"
      />
      <FieldMessage message={errors?.heightCm} />
      <TextField
        label={t('customer.weightKgLabel')}
        value={draft.weightKg}
        onChangeText={(value) => onChange('weightKg', value)}
        keyboardType={decimalKeyboard}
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
  requestId: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
})
