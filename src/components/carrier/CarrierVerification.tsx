import { t } from '@/lib/i18n'
import { ScrollView, StyleSheet, Text, View } from 'react-native'

import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { carrierLicenceStatus, type CarrierVerificationStatus } from '@/lib/carrier-verification'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

function statusLabel(status: CarrierVerificationStatus): string {
  if (status === 'verified') {
    return t('carrier.verifiedStatus')
  }
  return t('carrier.pendingVerification')
}

function statusColor(status: CarrierVerificationStatus): string {
  if (status === 'verified') {
    return colors.success
  }
  return colors.warning
}

function statusBody(status: CarrierVerificationStatus): string {
  if (status === 'verified') {
    return t('carrier.verificationVerifiedBody')
  }
  return t('carrier.verificationPendingBody')
}

export function CarrierVerification() {
  const { profile } = useAuth()

  if (!profile || profile.role !== 'carrier') {
    return (
      <View style={styles.card}>
        <EmptyState title={t('carrier.verificationScreenTitle')} message={t('carrier.offersLockedMessage')} />
      </View>
    )
  }

  const status = carrierLicenceStatus(profile)
  const license = profile.license_number?.trim() || t('common.emptyValue')

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>{t('carrier.verificationScreenTitle')}</Text>
      <Text style={styles.hint}>{t('carrier.verificationScreenHint')}</Text>

      <View style={styles.card}>
        {status ? <Badge label={statusLabel(status)} color={statusColor(status)} /> : null}
        <Text style={styles.caption}>{t('auth.license')}</Text>
        <Text style={styles.license}>{license}</Text>
        <Text style={styles.body}>{status ? statusBody(status) : t('carrier.offersLockedMessage')}</Text>
      </View>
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
})
