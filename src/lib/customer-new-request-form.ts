/**
 * Form parsing and validation helpers for the customer new-request screen.
 * Logic matches the former local helpers in CustomerNewRequest.
 */

import { requestErrorText, t } from '@/lib/i18n'
import { normalizeUserNumber } from '@/lib/user-number'
import { validateNewPackage, type NewPackageInput } from '@/lib/queries/packages'
import { validateRequestEdits, type RequestEdits } from '@/lib/queries/requests'

export type PackageField = 'description' | 'lengthCm' | 'widthCm' | 'heightCm' | 'weightKg' | 'quantity'

export type PackageDraft = {
  key: string
  description: string
  lengthCm: string
  widthCm: string
  heightCm: string
  weightKg: string
  quantity: string
}

export type FieldErrors = {
  pickupAddress?: string
  pickupCity?: string
  destinationAddress?: string
  destinationCity?: string
  preferredPickupDate?: string
  packages?: string
  items: Record<string, Partial<Record<PackageField, string>>>
}

export function emptyEdits(): RequestEdits {
  return {
    pickupAddress: '',
    pickupCity: '',
    destinationAddress: '',
    destinationCity: '',
    preferredPickupDate: '',
  }
}

export function emptyPackage(key: string): PackageDraft {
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

export function blankErrors(): FieldErrors {
  return { items: {} }
}

export function parsePositive(value: string): number | null {
  const normalized = normalizeUserNumber(value)
  if (normalized === null || !/^\d+(\.\d+)?$/.test(normalized)) {
    return null
  }
  const parsed = Number(normalized)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

export function dateFromIso(value: string): Date | null {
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

export function formatPickupDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseQuantity(value: string): number | null {
  const normalized = normalizeUserNumber(value)
  if (normalized === null || !/^\d+$/.test(normalized)) {
    return null
  }
  const parsed = Number(normalized)
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null
}

export function applyRouteErrors(edits: RequestEdits, errors: FieldErrors) {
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
  if (
    pickupAddress !== '' &&
    destinationAddress !== '' &&
    pickupAddress.toLowerCase() === destinationAddress.toLowerCase()
  ) {
    errors.destinationAddress = requestErrorText('same_address')
  }
  if (
    pickupCity !== '' &&
    destinationCity !== '' &&
    pickupCity.toLowerCase() === destinationCity.toLowerCase()
  ) {
    errors.destinationCity = requestErrorText('same_address')
  }
}

export function readPackage(draft: PackageDraft, errors: FieldErrors): NewPackageInput | null {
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
  if (
    description === '' ||
    lengthCm === null ||
    widthCm === null ||
    heightCm === null ||
    weightKg === null ||
    quantity === null
  ) {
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

export function hasErrors(errors: FieldErrors): boolean {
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
  return Object.values(errors.items).some((item) =>
    Object.values(item).some((value) => value !== undefined && value !== ''),
  )
}

export function readForm(edits: RequestEdits, drafts: PackageDraft[], checkRoute: boolean) {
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
