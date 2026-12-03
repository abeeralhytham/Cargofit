/**
 * Display helpers. Units match the schema: cm, kg, m³, SAR.
 * Dates are shown in Asia/Riyadh.
 * PostgREST often returns numeric columns as strings, so these accept both.
 */

import { getIntlLocale, t } from '@/lib/i18n'

const riyadhDate: Intl.DateTimeFormatOptions = {
  timeZone: 'Asia/Riyadh',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}

export function asNumber(value: number | string): number | null {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Shipment number: CF- plus ref_no, zero-padded to 6 digits.
 * A value with more than 6 digits is shown in full.
 */
export function formatShipmentRef(refNo: number | string | null | undefined): string {
  const value = typeof refNo === 'number' ? refNo : typeof refNo === 'string' && refNo.trim() !== '' ? Number(refNo) : Number.NaN
  if (!Number.isFinite(value) || value < 0) {
    return ''
  }
  const digits = String(Math.trunc(value))
  return `CF-${digits.padStart(6, '0')}`
}

/** Route, Riyadh departure date, and plate. Empty parts are left out. */
export function formatTripLabel(input: {
  originCity: string
  destinationCity: string
  departureAt: string
  plate?: string
}): string {
  const origin = input.originCity.trim()
  const destination = input.destinationCity.trim()
  const route =
    origin !== '' && destination !== ''
      ? `${origin} ${t('customer.routeArrow')} ${destination}`
      : origin || destination
  const departure = input.departureAt.trim()
  const date = departure !== '' ? formatDate(departure) : ''
  const plate = input.plate?.trim() ?? ''
  return [route, date, plate].filter((part) => part !== '').join(' · ')
}

export function formatDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    return String(value)
  }
  return new Intl.DateTimeFormat(getIntlLocale(), riyadhDate).format(date)
}

const riyadhDateTime: Intl.DateTimeFormatOptions = {
  ...riyadhDate,
  hour: '2-digit',
  minute: '2-digit',
}

export function formatDateTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    return String(value)
  }
  return new Intl.DateTimeFormat(getIntlLocale(), riyadhDateTime).format(date)
}

/** Compact local form value for trip inputs, Asia/Riyadh wall clock. */
export function toDateTimeInputValue(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)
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
  return `${read('year')}-${read('month')}-${read('day')} ${read('hour')}:${read('minute')}`
}

export function formatSAR(amount: number | string): string {
  const value = asNumber(amount)
  if (value === null) {
    return String(amount)
  }
  return new Intl.NumberFormat(getIntlLocale() === 'ar-SA' ? 'ar-SA' : 'en-SA', {
    style: 'currency',
    currency: 'SAR',
  }).format(value)
}

export function formatDimensions(
  lengthCm: number | string,
  widthCm: number | string,
  heightCm: number | string,
): string {
  const unit = t('common.unitCm')
  const length = asNumber(lengthCm)
  const width = asNumber(widthCm)
  const height = asNumber(heightCm)
  if (length === null || width === null || height === null) {
    return `${lengthCm} × ${widthCm} × ${heightCm} ${unit}`
  }
  return `${length} × ${width} × ${height} ${unit}`
}

export function formatWeight(kg: number | string): string {
  const unit = t('common.unitKg')
  const value = asNumber(kg)
  if (value === null) {
    return `${kg} ${unit}`
  }
  return `${value} ${unit}`
}

export function formatVolume(m3: number | string): string {
  const unit = t('common.unitM3')
  const value = asNumber(m3)
  if (value === null) {
    return `${m3} ${unit}`
  }
  return `${value} ${unit}`
}

export function formatDistanceKm(km: number | string): string {
  const unit = t('common.unitKm')
  const value = asNumber(km)
  if (value === null) {
    return `${km} ${unit}`
  }
  return `${Math.round(value)} ${unit}`
}
