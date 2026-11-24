/**
 * Pure helpers for customer offer comparison UI.
 * Keep logic identical to the former local helpers in CustomerOffers.
 */

import { t } from '@/lib/i18n'
import type { MockOffer } from '@/lib/preview-offers'

export function availabilityText(offer: MockOffer): string | null {
  if (offer.availability === 'insufficient_capacity') {
    return t('customer.offerCapacity')
  }
  if (offer.availability === 'unavailable') {
    return t('customer.offerUnavailable')
  }
  return null
}

export function canAccept(offer: MockOffer): boolean {
  return offer.status === 'pending' && offer.availability === 'available'
}
