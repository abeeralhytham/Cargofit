/**
 * Local customer profile edits for the profile screen.
 * These are not database records. Do not send them to Supabase.
 */

export type LocalCustomerProfile = {
  fullName: string
  email: string
  phone: string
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
