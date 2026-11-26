import { t } from '@/lib/i18n'

/**
 * Local customer profile edits for the profile screen.
 * These are not database records. Do not send them to Supabase.
 */

export type LocalCustomerProfile = {
  fullName: string
  email: string
  phone: string
}

export type ProfileErrors = {
  fullName?: string
  email?: string
  phone?: string
}

export function validateProfile(draft: LocalCustomerProfile): ProfileErrors {
  const errors: ProfileErrors = {}
  if (!draft.fullName.trim()) {
    errors.fullName = t('customer.profileNameRequired')
  }
  if (!draft.email.trim()) {
    errors.email = t('customer.profileEmailRequired')
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
    errors.email = t('customer.profileEmailInvalid')
  }
  const digits = draft.phone.replace(/\D/g, '')
  if (!draft.phone.trim()) {
    errors.phone = t('customer.profilePhoneRequired')
  } else if (digits.length < 8) {
    errors.phone = t('customer.profilePhoneInvalid')
  }
  return errors
}

const LOAD_MS = 350
const saved = new Map<string, LocalCustomerProfile>()

const previewSeed: LocalCustomerProfile = {
  fullName: 'Preview User',
  email: 'preview.customer@cargofit.app',
  phone: '+966 50 000 0000',
}

export function loadLocalCustomerProfile(
  profileId: string,
  base: LocalCustomerProfile,
): Promise<LocalCustomerProfile> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const stored = saved.get(profileId)
      if (stored) {
        resolve({ ...stored })
        return
      }
      if (profileId === 'preview') {
        resolve({
          ...previewSeed,
          fullName: base.fullName.trim() || previewSeed.fullName,
        })
        return
      }
      resolve({
        fullName: base.fullName,
        email: base.email,
        phone: base.phone,
      })
    }, LOAD_MS)
  })
}

export function saveLocalCustomerProfile(profileId: string, next: LocalCustomerProfile): LocalCustomerProfile {
  const stored = {
    fullName: next.fullName.trim(),
    email: next.email.trim(),
    phone: next.phone.trim(),
  }
  saved.set(profileId, stored)
  return stored
}
