import type { Href } from 'expo-router'

export type AuthRole = 'customer' | 'carrier'

type RoleProfile = {
  role: string
  account_status: 'active' | 'suspended'
} | null | undefined

/** Role home. The segment is part of the URL, so a direct link cannot open the other role. */
export function dashboardHref(role: AuthRole): Href {
  // The public URL is the role segment. Group names are not part of the address.
  return (role === 'customer' ? '/customer' : '/carrier') as Href
}

export function canAccessRole(profile: RoleProfile, role: AuthRole): boolean {
  return profile?.account_status !== 'suspended' && profile?.role === role
}

/** Where to send someone who is not allowed on this role's screens. */
export function deniedRoleHref(profile: RoleProfile): Href {
  if (
    profile &&
    profile.account_status !== 'suspended' &&
    (profile.role === 'customer' || profile.role === 'carrier')
  ) {
    return dashboardHref(profile.role)
  }
  return '/welcome'
}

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
