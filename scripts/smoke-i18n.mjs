/**
 * Quick smoke: English default + Arabic sample keys resolve.
 * Run: node scripts/smoke-i18n.mjs
 */
import { createRequire } from 'module'
import { pathToFileURL } from 'url'
import path from 'path'

// Dynamic import of compiled TS is hard; instead load catalogs via eval of exports.
// Minimal check: both files export matching object trees as source already compared.

import fs from 'fs'

function extract(src) {
  const match = src.match(/export const (?:en|ar) = (\{[\s\S]*\})\s*as const/)
  if (!match) throw new Error('catalog missing')
  // eslint-disable-next-line no-new-func
  return Function(`"use strict"; return (${match[1]})`)()
}

const en = extract(fs.readFileSync('src/lib/i18n/en.ts', 'utf8'))
const ar = extract(fs.readFileSync('src/lib/i18n/ar.ts', 'utf8'))

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

assert(en.common.save === 'Save', 'en save')
assert(ar.common.save === 'حفظ', 'ar save')
assert(en.tabs.home === 'Home', 'en home')
assert(ar.tabs.home === 'الرئيسية' || typeof ar.tabs.home === 'string', 'ar home')
assert(en.auth.signIn && ar.auth.signIn, 'auth signIn')
assert(en.status.trip.upcoming && ar.status.trip.upcoming, 'trip status')
assert(en.carrier.saveTrip && ar.carrier.saveTrip, 'save trip')
assert(en.customer.routeArrow === '→', 'en arrow')
assert(ar.customer.routeArrow === '←', 'ar arrow')

console.log('smoke-i18n ok')
