import { t } from '@/lib/i18n'
import type { Session } from '@supabase/supabase-js'
import { useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import {
  canUsePreview,
  createLocalSessionProfile,
  createPreviewProfile,
  type LocalSessionOptions,
  type PreviewProfile,
  type PreviewRole,
} from '@/lib/preview'
import { supabase } from '@/lib/supabase'
import { AuthContext, type AppProfile, type AuthContextValue } from '@/providers/auth-context'

export type { AppProfile } from '@/providers/auth-context'

function readOptionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

function readProfile(value: unknown): AppProfile | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  const row = value as Record<string, unknown>
  const { id, full_name, phone, role, account_status } = row
  if (typeof id !== 'string' || typeof full_name !== 'string' || typeof phone !== 'string') {
    return null
  }
  if (role !== 'customer' && role !== 'carrier' && role !== 'admin') {
    return null
  }
  if (account_status !== 'active' && account_status !== 'suspended') {
    return null
  }
  const licenseNumber = readOptionalText(row.license_number)
  const licenseVerifiedAt = readOptionalText(row.license_verified_at)
  const carrierVerified = role === 'carrier' ? licenseVerifiedAt !== null : true
  return {
    id,
    full_name,
    phone,
    role,
    account_status,
    carrierVerified,
    carrierVerificationStatus: role === 'carrier' ? (carrierVerified ? 'verified' : 'pending') : 'verified',
    license_number: licenseNumber,
    license_verified_at: licenseVerifiedAt,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionChecked, setSessionChecked] = useState(supabase === null)
  const [realProfile, setRealProfile] = useState<AppProfile | null>(null)
  const [previewProfile, setPreviewProfile] = useState<PreviewProfile | null>(null)
  const [authMessage, setAuthMessage] = useState<string | null>(null)
  const userId = session?.user.id

  useEffect(() => {
    if (!supabase) {
      return
    }
    const client = supabase
    let active = true

    client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) {
          return
        }
        if (error) {
          setAuthMessage(error.message)
          setSessionChecked(true)
          return
        }
        setSession(data.session)
        setSessionChecked(true)
      })
      .catch(() => {
        if (!active) {
          return
        }
        setAuthMessage(t('auth.profileError'))
        setSessionChecked(true)
      })

    const { data } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      if (!next) {
        setRealProfile(null)
      }
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!supabase || !userId) {
      return
    }
    const client = supabase
    let active = true

    async function rejectSession(message: string) {
      if (!active) {
        return
      }
      setRealProfile(null)
      setAuthMessage(message)
      try {
        await client.auth.signOut()
      } catch {
        if (active) {
          setSession(null)
        }
      }
    }

    async function loadProfile() {
      if (!userId) {
        return
      }
      const { data, error } = await client
        .from('profiles')
        .select('id, full_name, phone, role, account_status, license_number, license_verified_at')
        .eq('id', userId)
        .single()
      if (!active) {
        return
      }

      const next = readProfile(data)
      if (error || !next) {
        await rejectSession(t('auth.profileError'))
        return
      }
      if (next.account_status === 'suspended') {
        await rejectSession(t('auth.suspended'))
        return
      }
      if (next.role === 'admin') {
        await rejectSession(t('auth.adminBlocked'))
        return
      }

      setAuthMessage(null)
      setRealProfile(next)
    }

    void loadProfile()
    return () => {
      active = false
    }
  }, [userId])

  const signOut = useCallback(async () => {
    setAuthMessage(null)
    if (previewProfile) {
      setPreviewProfile(null)
      return
    }
    await supabase?.auth.signOut()
  }, [previewProfile])

  const enterPreview = useCallback((role: PreviewRole) => {
    if (!canUsePreview()) {
      return
    }
    setAuthMessage(null)
    setPreviewProfile(createPreviewProfile(role))
  }, [])

  /** Local mock login from the Login screen. Does not call Supabase. */
  const enterLocalSession = useCallback((options: LocalSessionOptions) => {
    if (options.account_status === 'suspended') {
      return
    }
    setAuthMessage(null)
    setPreviewProfile(createLocalSessionProfile(options))
  }, [])

  /** Rejected carriers can update the license and resubmit for local review. */
  const resubmitCarrierLicense = useCallback((transportLicense: string) => {
    const license = transportLicense.trim()
    if (license.length < 3) {
      return { ok: false as const, reason: 'missing_license' }
    }
    if (!previewProfile || previewProfile.role !== 'carrier') {
      return { ok: false as const, reason: 'not_local_carrier' }
    }
    if (previewProfile.carrierVerificationStatus !== 'rejected') {
      return { ok: false as const, reason: 'not_rejected' }
    }
    setPreviewProfile({
      ...previewProfile,
      transportLicense: license,
      carrierVerified: false,
      carrierVerificationStatus: 'pending',
    })
    return { ok: true as const }
  }, [previewProfile])

  const isPreview = previewProfile !== null
  const profile = isPreview ? previewProfile : realProfile
  const loading = isPreview
    ? false
    : !sessionChecked || (userId !== undefined && realProfile?.id !== userId)

  const value = useMemo<AuthContextValue>(
    () => ({
      session: isPreview ? null : session,
      profile,
      loading: isPreview ? false : loading,
      isPreview,
      authMessage,
      signOut,
      enterPreview,
      enterLocalSession,
      resubmitCarrierLicense,
    }),
    [
      authMessage,
      enterLocalSession,
      enterPreview,
      isPreview,
      loading,
      profile,
      resubmitCarrierLicense,
      session,
      signOut,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return value
}
