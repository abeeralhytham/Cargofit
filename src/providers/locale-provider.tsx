import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { LocaleProvider as RouterLocaleProvider } from 'expo-router'

import {
  getAppLocale,
  getTextDirection,
  initAppLocale,
  setAppLocale,
  subscribeLocale,
  t as translate,
  type AppLocale,
  type TextDirection,
} from '@/lib/i18n'
import type { TranslateOptions } from 'i18n-js'
import { colors } from '@/theme/colors'

type LocaleContextValue = {
  locale: AppLocale
  direction: TextDirection
  isRTL: boolean
  ready: boolean
  setLocale: (locale: AppLocale) => Promise<void>
  t: (key: string, options?: TranslateOptions) => string
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

export function AppLocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>(getAppLocale())
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    initAppLocale().then((next) => {
      if (!active) {
        return
      }
      setLocaleState(next)
      setReady(true)
    })
    const unsubscribe = subscribeLocale(() => {
      setLocaleState(getAppLocale())
    })
    if (__DEV__ && typeof globalThis !== 'undefined') {
      ;(globalThis as { __setCargofitLocale?: (locale: AppLocale) => Promise<void> }).__setCargofitLocale =
        setAppLocale
    }
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const t = useCallback((key: string, options?: TranslateOptions) => {
    void locale
    return translate(key, options)
  }, [locale])

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      direction: getTextDirection(locale),
      isRTL: locale === 'ar',
      ready,
      setLocale: setAppLocale,
      t,
    }),
    [locale, ready, t],
  )

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.accent} />
      </View>
    )
  }

  return (
    <LocaleContext.Provider value={value}>
      <RouterLocaleProvider direction={value.direction}>{children}</RouterLocaleProvider>
    </LocaleContext.Provider>
  )
}

export function useAppLocale(): LocaleContextValue {
  const value = useContext(LocaleContext)
  if (!value) {
    throw new Error('useAppLocale must be used within AppLocaleProvider')
  }
  return value
}

/** Reactive translator bound to the active locale. */
export function useT() {
  return useAppLocale().t
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
})
