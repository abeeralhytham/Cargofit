import { t } from '@/lib/i18n'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { TextField } from '@/components/ui/TextField'
import {
  resolveCarrierVerificationStatus,
  type CarrierVerificationStatus,
} from '@/lib/carrier-verification'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

function statusLabel(status: CarrierVerificationStatus): string {
  if (status === 'verified') {
    return t('carrier.verifiedStatus')
  }
  if (status === 'rejected') {
    return t('carrier.rejectedStatus')
  }
  return t('carrier.pendingVerification')
}

function statusColor(status: CarrierVerificationStatus): string {
  if (status === 'verified') {
    return colors.success
  }
  if (status === 'rejected') {
    return colors.danger
  }
  return colors.warning
}

function statusBody(status: CarrierVerificationStatus): string {
  if (status === 'verified') {
    return t('carrier.verificationVerifiedBody')
  }
  if (status === 'rejected') {
    return t('carrier.verificationRejectedBody')
  }
  return t('carrier.verificationPendingBody')
}

export function CarrierVerification() {
  const { profile, resubmitCarrierLicense } = useAuth()
  const [draftLicense, setDraftLicense] = useState(profile?.transportLicense ?? '')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  if (!profile || profile.role !== 'carrier') {
    return (
      <View style={styles.card}>
        <EmptyState title={t('carrier.verificationScreenTitle')} message={t('carrier.offersLockedMessage')} />
      </View>
    )
  }

  const status = resolveCarrierVerificationStatus(
    profile.carrierVerificationStatus,
    profile.carrierVerified,
  )
  const license = profile.transportLicense?.trim() || t('common.emptyValue')

  function onResubmit() {
    setError(null)
    setNotice(null)
    const result = resubmitCarrierLicense(draftLicense)
    if (!result.ok) {
      setError(t('carrier.licenseResubmitError'))
      return
    }
    setNotice(t('carrier.licenseResubmitted'))
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>{t('carrier.verificationScreenTitle')}</Text>
      <Text style={styles.hint}>{t('carrier.verificationScreenHint')}</Text>

      <View style={[styles.card, status === 'rejected' ? styles.cardRejected : null]}>
        <Badge label={statusLabel(status)} color={statusColor(status)} />
        <Text style={styles.caption}>{t('auth.license')}</Text>
        <Text style={styles.license}>{license}</Text>
        <Text style={styles.body}>{statusBody(status)}</Text>
      </View>

      {status === 'rejected' ? (
        <View style={styles.card}>
          <Text style={styles.section}>{t('carrier.updateLicenseTitle')}</Text>
          <Text style={styles.muted}>{t('carrier.updateLicenseHint')}</Text>
          <TextField
            label={t('auth.license')}
            value={draftLicense}
            onChangeText={(value) => {
              setDraftLicense(value)
              setError(null)
            }}
            autoCapitalize="characters"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          <Button label={t('carrier.resubmitLicense')} variant="brand" onPress={onResubmit} />
        </View>
      ) : null}

      {status === 'pending' && notice ? <Text style={styles.notice}>{notice}</Text> : null}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  title: {
    color: colors.petrol,
    fontSize: 28,
    fontWeight: '700',
  },
  hint: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: -spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardRejected: {
    borderColor: colors.danger,
  },
  caption: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  license: {
    color: colors.petrol,
    fontSize: 20,
    fontWeight: '700',
  },
  body: {
    color: colors.textMuted,
    fontSize: 14,
  },
  section: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  muted: {
    color: colors.textMuted,
    fontSize: 13,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  notice: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '600',
  },
})
