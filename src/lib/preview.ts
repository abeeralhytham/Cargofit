import {
  resolveCarrierVerificationStatus,
  type CarrierVerificationStatus,
} from '@/lib/carrier-verification'
import { en } from '@/lib/i18n/en'
import { isSupabaseConfigured } from '@/lib/supabase'

export type PreviewRole = 'customer' | 'carrier'

export type LocalSessionOptions = {
  role: PreviewRole
  fullName?: string
  phone?: string
  email?: string
  transportLicense?: string
  account_status?: 'active' | 'suspended'
  carrierVerified?: boolean
  carrierVerificationStatus?: CarrierVerificationStatus
}

/**
 * In-memory stand-in for a profiles row. Not a database record.
 * id is the word "preview", not a uuid. Do not send it to Supabase.
 */
export type PreviewProfile = {
  id: 'preview'
  full_name: string
  phone: string
  /** Mock-only display email when there is no Supabase session. */
  email: string
  /** Mock-only transport license for carrier profile display. */
  transportLicense: string
  role: PreviewRole
  account_status: 'active' | 'suspended'
  carrierVerified: boolean
  carrierVerificationStatus: CarrierVerificationStatus
}

/** Preview exists only in local dev, and only before the env vars are set. */
export function canUsePreview(): boolean {
  return __DEV__ && !isSupabaseConfigured
}

export function createPreviewProfile(role: PreviewRole): PreviewProfile {
  return {
    id: 'preview',
    full_name: en.preview.userName,
    phone: role === 'carrier' ? '+966 50 000 0000' : '',
    email: role === 'carrier' ? 'preview.carrier@cargofit.app' : 'preview.customer@cargofit.app',
    transportLicense: role === 'carrier' ? 'TL-PREVIEW' : '',
    role,
    account_status: 'active',
    carrierVerified: true,
    carrierVerificationStatus: 'verified',
  }
}

/** Local mock login session. Suspended accounts must not call this. */
export function createLocalSessionProfile(options: LocalSessionOptions): PreviewProfile {
  const carrierVerificationStatus =
    options.role === 'carrier'
      ? resolveCarrierVerificationStatus(
          options.carrierVerificationStatus,
          options.carrierVerified ?? true,
        )
      : 'verified'
  const carrierVerified = options.role === 'carrier' ? carrierVerificationStatus === 'verified' : true
  return {
    id: 'preview',
    full_name: options.fullName?.trim() || en.preview.userName,
    phone: options.phone?.trim() ?? '',
    email: options.email?.trim() ?? '',
    transportLicense: options.role === 'carrier' ? (options.transportLicense?.trim() ?? '') : '',
    role: options.role,
    account_status: options.account_status ?? 'active',
    carrierVerified,
    carrierVerificationStatus,
  }
}
