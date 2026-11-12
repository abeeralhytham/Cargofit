/**
 * Display helpers. Units match the schema: cm, kg, m³, SAR.
 * Dates are shown in Asia/Riyadh.
 * PostgREST often returns numeric columns as strings, so these accept both.
 */

const riyadhDate: Intl.DateTimeFormatOptions = {
  timeZone: 'Asia/Riyadh',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}

function asNumber(value: number | string): number | null {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function formatDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    return String(value)
  }
  return new Intl.DateTimeFormat('en-GB', riyadhDate).format(date)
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
  return new Intl.DateTimeFormat('en-GB', riyadhDateTime).format(date)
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
  return new Intl.NumberFormat('en-SA', {
    style: 'currency',
    currency: 'SAR',
  }).format(value)
}

export function formatDimensions(
  lengthCm: number | string,
  widthCm: number | string,
  heightCm: number | string,
): string {
  const length = asNumber(lengthCm)
  const width = asNumber(widthCm)
  const height = asNumber(heightCm)
  if (length === null || width === null || height === null) {
    return `${lengthCm} × ${widthCm} × ${heightCm} cm`
  }
  return `${length} × ${width} × ${height} cm`
}

export function formatWeight(kg: number | string): string {
  const value = asNumber(kg)
  if (value === null) {
    return `${kg} kg`
  }
  return `${value} kg`
}

export function formatVolume(m3: number | string): string {
  const value = asNumber(m3)
  if (value === null) {
    return `${m3} m³`
  }
  return `${value} m³`
}

export function formatDistanceKm(km: number | string): string {
  const value = asNumber(km)
  if (value === null) {
    return `${km} km`
  }
  return `${Math.round(value)} km`
}
