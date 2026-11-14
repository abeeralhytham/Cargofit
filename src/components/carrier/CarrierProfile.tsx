import { t } from '@/lib/i18n'
import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'

import { LanguageSettings } from '@/components/shared/LanguageSettings'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import {
  resolveCarrierVerificationStatus,
  type CarrierVerificationStatus,
} from '@/lib/carrier-verification'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

function initials(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] ?? ''
  return first.slice(0, 1).toUpperCase() || '?'
}

function verificationLabel(status: CarrierVerificationStatus): string {
  if (status === 'verified') {
    return t('carrier.verifiedStatus')
  }
  if (status === 'rejected') {
    return t('carrier.rejectedStatus')
  }
  return t('carrier.pendingVerification')
}

function verificationColor(status: CarrierVerificationStatus): string {
  if (status === 'verified') {
    return colors.success
  }
  if (status === 'rejected') {
    return colors.danger
  }
  return colors.warning
}

export function CarrierProfile() {
  const { profile, session, signOut } = useAuth()
  const [confirmSignOut, setConfirmSignOut] = useState(false)

  if (!profile || profile.role !== 'carrier') {
    return (
      <View style={styles.card}>
        <EmptyState title={t('profile.title')} message={t('carrier.offersLockedMessage')} />
      </View>
    )
  }

  const verification = resolveCarrierVerificationStatus(
    profile.carrierVerificationStatus,
    profile.carrierVerified,
  )
  const email = session?.user.email || profile.email || t('common.emptyValue')
  const phone = profile.phone.trim() || t('common.emptyValue')
  const license = profile.transportLicense?.trim() || t('common.emptyValue')

  async function onSignOut() {
    await signOut()
    router.replace('/welcome')
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>{t('profile.title')}</Text>

      <View style={styles.card}>
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarLabel}>{initials(profile.full_name)}</Text>
          </View>
          <View style={styles.identityCopy}>
            <Text style={styles.name}>{profile.full_name}</Text>
            <View style={styles.badges}>
              <StatusBadge kind="role" value={profile.role} />
              <StatusBadge kind="account" value={profile.account_status} />
              <Badge label={verificationLabel(verification)} color={verificationColor(verification)} />
            </View>
          </View>
        </View>

        <ProfileLine label={t('carrier.roleLabel')} value={t('status.role.carrier')} />
        <ProfileLine label={t('profile.email')} value={email} />
        <ProfileLine label={t('profile.phone')} value={phone} />
        <ProfileLine label={t('auth.license')} value={license} />
        <ProfileLine
          label={t('carrier.accountStatusLabel')}
          value={
            profile.account_status === 'suspended' ? t('status.account.suspended') : t('status.account.active')
          }
        />
        <ProfileLine label={t('carrier.verificationLabel')} value={verificationLabel(verification)} />

        <View
          style={[
            styles.notice,
            verification === 'verified' ? styles.noticeVerified : null,
            verification === 'rejected' ? styles.noticeRejected : null,
          ]}
        >
          <Text style={styles.noticeTitle}>
            {verification === 'verified'
              ? t('carrier.verifiedStatus')
              : verification === 'rejected'
                ? t('carrier.rejectedNoticeTitle')
                : t('carrier.verificationNoticeTitle')}
          </Text>
          <Text style={styles.noticeBody}>
            {verification === 'verified'
              ? t('carrier.verifiedNoticeMessage')
              : verification === 'rejected'
                ? t('carrier.rejectedNoticeMessage')
                : t('carrier.verificationNoticeMessage')}
          </Text>
        </View>

        <Button
          label={t('carrier.openVerification')}
          variant="secondary"
          onPress={() => router.push('/(carrier)/verification')}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{t('customer.profileSettings')}</Text>
        <LanguageSettings onOpen={() => setConfirmSignOut(false)} />

        {confirmSignOut ? (
          <>
            <Text style={styles.section}>{t('carrier.profileLogOutTitle')}</Text>
            <Text style={styles.muted}>{t('carrier.profileLogOutMessage')}</Text>
            <Button label={t('auth.signOut')} variant="brand" onPress={() => void onSignOut()} />
            <Button label={t('carrier.profileStay')} variant="secondary" onPress={() => setConfirmSignOut(false)} />
          </>
        ) : (
          <Button label={t('auth.signOut')} variant="secondary" onPress={() => setConfirmSignOut(true)} />
        )}
      </View>
    </ScrollView>
  )
}

function ProfileLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.caption}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.sm + spacing.xs,
    paddingBottom: spacing.lg,
  },
  title: {
    color: colors.petrol,
    fontSize: 28,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm + spacing.xs,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  identityCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
  },
  avatarLabel: {
    color: colors.petrol,
    fontSize: 28,
    fontWeight: '700',
  },
  name: {
    color: colors.petrol,
    fontSize: 20,
    fontWeight: '700',
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  line: {
    gap: 2,
  },
  caption: {
    color: colors.textMuted,
    fontSize: 12,
  },
  value: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '600',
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
  notice: {
    backgroundColor: colors.ice,
    borderRadius: 16,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.lime,
  },
  noticeVerified: {
    borderColor: colors.border,
  },
  noticeRejected: {
    borderColor: colors.danger,
  },
  noticeTitle: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '700',
  },
  noticeBody: {
    color: colors.textMuted,
    fontSize: 13,
  },
})
