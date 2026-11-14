/**
 * Frontend-only carrier license verification helpers.
 * Maps cleanly to a future admin-reviewed backend flag.
 */

export type CarrierVerificationStatus = 'pending' | 'verified' | 'rejected'

/** Offer submission is allowed only when the license is verified. */
export function isCarrierOfferAllowed(status: CarrierVerificationStatus | undefined, carrierVerified: boolean): boolean {
  if (status) {
    return status === 'verified'
  }
  return carrierVerified
}

export function resolveCarrierVerificationStatus(
  status: CarrierVerificationStatus | undefined,
  carrierVerified: boolean,
): CarrierVerificationStatus {
  if (status) {
    return status
  }
  return carrierVerified ? 'verified' : 'pending'
}
