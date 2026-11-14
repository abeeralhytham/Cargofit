import { en } from '@/lib/i18n/en'
import { isSupabaseConfigured } from '@/lib/supabase'

export type PreviewRole = 'customer' | 'carrier'

export type LocalSessionOptions = {
  role: PreviewRole
  fullName?: string
  account_status?: 'active' | 'suspended'
  carrierVerified?: boolean
}

/**
 * In-memory stand-in for a profiles row. Not a database record.
 * id is the word "preview", not a uuid. Do not send it to Supabase.
 */
export type PreviewProfile = {
  id: 'preview'
  full_name: string
  phone: ''
  role: PreviewRole
  account_status: 'active' | 'suspended'
  carrierVerified: boolean
}

/** Preview exists only in local dev, and only before the env vars are set. */
export function canUsePreview(): boolean {
  return __DEV__ && !isSupabaseConfigured
}

export function createPreviewProfile(role: PreviewRole): PreviewProfile {
  return {
    id: 'preview',
    full_name: en.preview.userName,
    phone: '',
    role,
    account_status: 'active',
    carrierVerified: true,
  }
}

/** Local mock login session. Suspended accounts must not call this. */
export function createLocalSessionProfile(options: LocalSessionOptions): PreviewProfile {
  const carrierVerified = options.role === 'carrier' ? (options.carrierVerified ?? true) : true
  return {
    id: 'preview',
    full_name: options.fullName?.trim() || en.preview.userName,
    phone: '',
    role: options.role,
    account_status: options.account_status ?? 'active',
    carrierVerified,
  }
}
