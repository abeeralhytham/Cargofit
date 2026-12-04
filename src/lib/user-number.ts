const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩'

function westernDigit(char: string): string | null {
  const arabic = ARABIC_INDIC.indexOf(char)
  if (arabic !== -1) {
    return String(arabic)
  }
  return char >= '0' && char <= '9' ? char : null
}

function isDecimalSeparator(char: string): boolean {
  return char === '.' || char === ',' || char === '،' || char === '٫'
}

/**
 * Maps Arabic-Indic digits to 0-9.
 * One dot, comma, Arabic comma, or Arabic decimal separator becomes a decimal point.
 * A second separator is rejected instead of being removed.
 * Other characters are kept so existing values such as 1e2 still parse as before.
 */
export function normalizeUserNumber(value: string): string | null {
  let normalized = ''
  let separated = false
  for (const char of value.trim()) {
    const digit = westernDigit(char)
    if (digit !== null) {
      normalized += digit
      continue
    }
    if (isDecimalSeparator(char)) {
      if (separated) {
        return null
      }
      separated = true
      normalized += '.'
      continue
    }
    normalized += char
  }
  return normalized
}

/** Positive length, weight, capacity, or volume. Zero and empty text are rejected. */
export function parsePositiveAmount(value: string): number | null {
  const normalized = normalizeUserNumber(value)
  if (normalized === null || normalized === '') {
    return null
  }
  const parsed = Number(normalized)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null
  }
  return parsed
}
