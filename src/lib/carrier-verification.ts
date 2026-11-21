/**
 * Carrier licence status from profiles.license_number and profiles.license_verified_at.
 * Pending means a licence number is on file and an admin has not verified it.
 * There is no rejected state.
 */

export type CarrierVerificationStatus = 'pending' | 'verified'

/** Offer submission is allowed only when the licence is verified. */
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

function present(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim() !== ''
}

/**
 * Verified when license_verified_at is set.
 * Pending when license_number is set and license_verified_at is not.
 * Null when the carrier has no licence number on file.
 */
export function carrierLicenceStatus(profile: {
  license_number?: string | null
  license_verified_at?: string | null
}): CarrierVerificationStatus | null {
  if (present(profile.license_verified_at)) {
    return 'verified'
  }
  if (present(profile.license_number)) {
    return 'pending'
  }
  return null
}
