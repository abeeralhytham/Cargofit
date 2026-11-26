/** datetime-local value interpreted as Asia/Riyadh, which does not observe DST. */
export function riyadhInputToDate(value: string): Date | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) {
    return null
  }
  const date = new Date(`${match[1]}T${match[2]}:${match[3]}:00+03:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

export function parsePrice(value: string): number | null {
  const normalized = value.replace(/,/g, '').trim()
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null
  }
  const amount = Number(normalized)
  return Number.isFinite(amount) && amount > 0 ? amount : null
}

export function groupPrice(raw: string): string {
  const cleaned = raw.replace(/,/g, '').replace(/[^\d.]/g, '')
  const dot = cleaned.indexOf('.')
  const whole = (dot === -1 ? cleaned : cleaned.slice(0, dot)).replace(/^0+(?=\d)/, '')
  const fraction = dot === -1 ? '' : cleaned.slice(dot + 1).replace(/\./g, '').slice(0, 2)
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  if (dot === -1) {
    return grouped
  }
  return `${grouped === '' ? '0' : grouped}.${fraction}`
}

export function defaultPickup(preferredPickupDate: string): string {
  const day = preferredPickupDate.trim().slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? `${day}T10:00` : ''
}

export function toPickerValue(value: string): Date {
  return riyadhInputToDate(value) ?? new Date()
}

export function fromPickerDate(date: Date): string {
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
  const hour = read('hour') === '24' ? '00' : read('hour')
  return `${read('year')}-${read('month')}-${read('day')}T${hour}:${read('minute')}`
}
