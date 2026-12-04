import AsyncStorage from '@react-native-async-storage/async-storage'
import { I18n, type TranslateOptions } from 'i18n-js'
import { I18nManager, Platform } from 'react-native'

import { ar } from '@/lib/i18n/ar'
import { en } from '@/lib/i18n/en'

export type AppLocale = 'en' | 'ar'
export type TextDirection = 'ltr' | 'rtl'

export const DEFAULT_LOCALE: AppLocale = 'en'
export const LOCALE_STORAGE_KEY = 'cargofit.locale'

const i18n = new I18n({ en, ar })
i18n.defaultLocale = DEFAULT_LOCALE
i18n.locale = DEFAULT_LOCALE
i18n.enableFallback = true

type Listener = () => void
const listeners = new Set<Listener>()

function notify() {
  listeners.forEach((listener) => listener())
}

export function subscribeLocale(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getAppLocale(): AppLocale {
  return i18n.locale === 'ar' ? 'ar' : 'en'
}

export function isRTLLocale(locale: AppLocale = getAppLocale()): boolean {
  return locale === 'ar'
}

export function getTextDirection(locale: AppLocale = getAppLocale()): TextDirection {
  return isRTLLocale(locale) ? 'rtl' : 'ltr'
}

export function getIntlLocale(locale: AppLocale = getAppLocale()): string {
  return locale === 'ar' ? 'ar-SA' : 'en-GB'
}

/** Dot-path keys into the translation tree, e.g. `carrier.saveTrip`. */
export function t(key: string, options?: TranslateOptions): string {
  return i18n.t(key, options)
}

export function departureOffsetText(days: number): string {
  const whole = Math.round(days)
  if (whole === 0) {
    return t('common.sameDayDeparture')
  }
  const count = Math.abs(whole)
  const unit = count === 1 ? t('common.dayOne') : t('common.dayMany')
  const when = whole > 0 ? t('common.afterDeparture') : t('common.beforeDeparture')
  return `${count} ${unit} ${when}`
}

const REQUEST_ERROR_KEYS: Record<string, string> = {
  missing: 'customer.editMissing',
  same_address: 'customer.editSameAddress',
  invalid_date: 'customer.editInvalidDate',
  edit_only_open: 'customer.editOnlyOpen',
  reopen_only_offered: 'customer.reopenOnlyOffered',
  cancel_closed: 'customer.cancelBlocked',
  not_found: 'customer.requestMissing',
  package_description: 'customer.descriptionRequired',
  package_size: 'customer.packageSizeInvalid',
  package_weight: 'customer.weightInvalid',
  package_quantity: 'customer.quantityInvalid',
  packages_required: 'customer.packagesRequired',
  create_unconfirmed: 'customer.createUnconfirmed',
  'Request not found': 'customer.requestMissing',
  'Only requests with offers can be reopened': 'customer.reopenOnlyOffered',
  'The shipment has already been picked up': 'customer.cancelBlocked',
  'This shipment cannot be cancelled': 'customer.cancelBlocked',
  'Preferred pickup date is in the past': 'customer.editInvalidDate',
  'Not allowed': 'customer.requestNotAllowed',
}

/** Maps stored error codes and known database phrases to localized copy. */
export function requestErrorText(message: string): string {
  const trimmed = message.trim()
  if (trimmed === '') {
    return ''
  }
  const exact = REQUEST_ERROR_KEYS[trimmed]
  if (exact) {
    return t(exact)
  }
  const phrase = Object.keys(REQUEST_ERROR_KEYS).find((key) => key.includes(' ') && trimmed.includes(key))
  return phrase ? t(REQUEST_ERROR_KEYS[phrase]) : t('common.actionFailed')
}

function applyWebDirection(direction: TextDirection) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return
  }
  document.documentElement.setAttribute('dir', direction)
  document.documentElement.setAttribute('lang', getAppLocale())
  if (document.body) {
    document.body.setAttribute('dir', direction)
  }
}

/**
 * Align React Native RTL flags with the selected app locale.
 * Native layout may need a reload after a direction flip; web updates immediately.
 */
export function applyLayoutDirection(locale: AppLocale) {
  const rtl = isRTLLocale(locale)
  const direction = getTextDirection(locale)
  applyWebDirection(direction)
  if (Platform.OS === 'web') {
    return { changed: false, direction }
  }
  const changed = I18nManager.isRTL !== rtl
  I18nManager.allowRTL(rtl)
  I18nManager.forceRTL(rtl)
  return { changed, direction }
}

export function setAppLocaleSync(locale: AppLocale) {
  i18n.locale = locale
  applyLayoutDirection(locale)
  notify()
}

export async function setAppLocale(locale: AppLocale): Promise<void> {
  setAppLocaleSync(locale)
  await AsyncStorage.setItem(LOCALE_STORAGE_KEY, locale)
}

function readDevOverride(): AppLocale | null {
  const raw = process.env.EXPO_PUBLIC_APP_LOCALE?.trim().toLowerCase()
  if (raw === 'ar' || raw === 'en') {
    return raw
  }
  return null
}

/** Resolve persisted / env locale. Default remains English. */
export async function initAppLocale(): Promise<AppLocale> {
  const override = readDevOverride()
  if (override) {
    setAppLocaleSync(override)
    return override
  }
  try {
    const stored = await AsyncStorage.getItem(LOCALE_STORAGE_KEY)
    if (stored === 'ar' || stored === 'en') {
      setAppLocaleSync(stored)
      return stored
    }
  } catch {
    // Keep default English when storage is unavailable.
  }
  setAppLocaleSync(DEFAULT_LOCALE)
  return DEFAULT_LOCALE
}

export { en, ar }
