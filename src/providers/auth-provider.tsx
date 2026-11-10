import { en } from '@/lib/i18n/en'
import type { Session } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { canUsePreview, createPreviewProfile, type PreviewProfile, type PreviewRole } from '@/lib/preview'
import { supabase } from '@/lib/supabase'

export type AppProfile = {
  id: string
  full_name: string
  phone: string
  role: 'customer' | 'carrier' | 'admin'
  account_status: 'active' | 'suspended'
  /** False only when sign-up stored carrier_verified: false. Legacy accounts stay allowed. */
  carrierVerified: boolean
}

type AuthContextValue = {
  session: Session | null
  profile: AppProfile | null
  loading: boolean
  isPreview: boolean
  authMessage: string | null
  signOut: () => Promise<void>
  enterPreview: (role: PreviewRole) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function isUnverifiedCarrier(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== 'object') {
    return false
  }
  return (metadata as Record<string, unknown>).carrier_verified === false
}

function readProfile(value: unknown, metadata: unknown): AppProfile | null {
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
  return {
    id,
    full_name,
    phone,
    role,
    account_status,
    carrierVerified: role !== 'carrier' || !isUnverifiedCarrier(metadata),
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
        setAuthMessage(en.auth.profileError)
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
      const { data, error } = await client
        .from('profiles')
        .select('id, full_name, phone, role, account_status')
        .eq('id', userId)
        .single()
      if (!active) {
        return
      }

      const next = readProfile(data, session?.user.user_metadata)
      if (error || !next) {
        await rejectSession(en.auth.profileError)
        return
      }
      if (next.account_status === 'suspended') {
        await rejectSession(en.auth.suspended)
        return
      }
      if (next.role === 'admin') {
        await rejectSession(en.auth.adminBlocked)
        return
      }

      setAuthMessage(null)
      setRealProfile(next)
    }

    void loadProfile()
    return () => {
      active = false
    }
  }, [session, userId])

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

  const isPreview = canUsePreview() && previewProfile !== null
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
    }),
    [authMessage, enterPreview, isPreview, loading, profile, session, signOut],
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
