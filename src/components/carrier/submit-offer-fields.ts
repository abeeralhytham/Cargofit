/** datetime-local value interpreted as Asia/Riyadh, which does not observe DST. */
export function riyadhInputToDate(value: string): Date | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(value)
  if (!match) {
    return null
  }
  const date = new Date(`${match[1]}T${match[2]}:${match[3]}:00+03:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

/** Arabic-Indic and Eastern Arabic-Indic digits. */
const WESTERN_DIGIT: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
}

function isDecimalSeparator(char: string): boolean {
  return char === '.' || char === ',' || char === '،' || char === '٫'
}

function westernDigit(char: string): string | null {
  if (WESTERN_DIGIT[char]) {
    return WESTERN_DIGIT[char]
  }
  return /^\d$/.test(char) ? char : null
}

/** Digits stay, and each decimal separator becomes a dot. Nothing else is kept. */
function canonicalPrice(raw: string): string {
  let normalized = ''
  for (const char of raw) {
    const digit = westernDigit(char)
    if (digit !== null) {
      normalized += digit
      continue
    }
    if (isDecimalSeparator(char)) {
      normalized += '.'
    }
  }
  return normalized
}

function trimWhole(digits: string): string {
  if (digits === '') {
    return ''
  }
  return digits.replace(/^0+(?=\d)/, '')
}

/**
 * One dot or one comma (including Arabic comma and Arabic decimal separator) is the decimal mark.
 * At most two decimal places. A thousands separator is left in place and rejected.
 */
export function parsePrice(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') {
    return null
  }
  let whole = ''
  let fraction = ''
  let separated = false
  for (const char of trimmed) {
    const digit = westernDigit(char)
    if (digit !== null) {
      if (separated) {
        fraction += digit
        if (fraction.length > 2) {
          return null
        }
      } else {
        whole += digit
      }
      continue
    }
    if (isDecimalSeparator(char)) {
      if (separated || whole === '') {
        return null
      }
      separated = true
      continue
    }
    return null
  }
  if (whole === '' || (separated && fraction === '')) {
    return null
  }
  const amount = Number(separated ? `${whole}.${fraction}` : whole)
  return Number.isFinite(amount) && amount > 0 ? amount : null
}

export function groupPrice(raw: string): string {
  const normalized = canonicalPrice(raw)
  const dot = normalized.indexOf('.')
  if (dot === -1) {
    return trimWhole(normalized)
  }
  if (normalized.indexOf('.', dot + 1) !== -1) {
    return normalized
  }
  const whole = trimWhole(normalized.slice(0, dot))
  const fraction = normalized.slice(dot + 1, dot + 3)
  return `${whole === '' ? '0' : whole}.${fraction}`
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
