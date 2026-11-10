export type AuthRole = 'customer' | 'carrier'

export function readAuthRole(value: string | string[] | undefined): AuthRole | null {
  const raw = Array.isArray(value) ? value[0] : value
  if (raw === 'customer' || raw === 'carrier') {
    return raw
  }
  return null
}

export const gccCountries = [
  { code: 'SA', name: 'Saudi Arabia', dial: '966', flag: '🇸🇦', pattern: /^5\d{8}$/ },
  { code: 'AE', name: 'United Arab Emirates', dial: '971', flag: '🇦🇪', pattern: /^5\d{8}$/ },
  { code: 'KW', name: 'Kuwait', dial: '965', flag: '🇰🇼', pattern: /^[569]\d{7}$/ },
  { code: 'QA', name: 'Qatar', dial: '974', flag: '🇶🇦', pattern: /^[3567]\d{7}$/ },
  { code: 'BH', name: 'Bahrain', dial: '973', flag: '🇧🇭', pattern: /^[36]\d{7}$/ },
  { code: 'OM', name: 'Oman', dial: '968', flag: '🇴🇲', pattern: /^[79]\d{7}$/ },
] as const

export type GccDial = (typeof gccCountries)[number]['dial']

/** Stored as +<dial><local digits>. Saudi Arabia is the default. */
export function normalizeGccPhone(input: string, dial: string): string | null {
  const country = gccCountries.find((item) => item.dial === dial) ?? gccCountries[0]
  let digits = input.replace(/\D/g, '')
  if (digits.startsWith(country.dial)) {
    digits = digits.slice(country.dial.length)
  }
  if (digits.startsWith('0')) {
    digits = digits.slice(1)
  }
  if (!country.pattern.test(digits)) {
    return null
  }
  return `+${country.dial}${digits}`
}
