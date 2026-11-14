import { en } from '@/lib/i18n/en'
import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, StyleSheet, Text, View } from 'react-native'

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
    return en.carrier.verifiedStatus
  }
  if (status === 'rejected') {
    return en.carrier.rejectedStatus
  }
  return en.carrier.pendingVerification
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
        <EmptyState title={en.profile.title} message={en.carrier.offersLockedMessage} />
      </View>
    )
  }

  const verification = resolveCarrierVerificationStatus(
    profile.carrierVerificationStatus,
    profile.carrierVerified,
  )
  const email = session?.user.email || profile.email || '—'
  const phone = profile.phone.trim() || '—'
  const license = profile.transportLicense?.trim() || '—'

  async function onSignOut() {
    await signOut()
    router.replace('/welcome')
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>{en.profile.title}</Text>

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

        <ProfileLine label={en.carrier.roleLabel} value={en.status.role.carrier} />
        <ProfileLine label={en.profile.email} value={email} />
        <ProfileLine label={en.profile.phone} value={phone} />
        <ProfileLine label={en.auth.license} value={license} />
        <ProfileLine
          label={en.carrier.accountStatusLabel}
          value={
            profile.account_status === 'suspended' ? en.status.account.suspended : en.status.account.active
          }
        />
        <ProfileLine label={en.carrier.verificationLabel} value={verificationLabel(verification)} />

        <View
          style={[
            styles.notice,
            verification === 'verified' ? styles.noticeVerified : null,
            verification === 'rejected' ? styles.noticeRejected : null,
          ]}
        >
          <Text style={styles.noticeTitle}>
            {verification === 'verified'
              ? en.carrier.verifiedStatus
              : verification === 'rejected'
                ? en.carrier.rejectedNoticeTitle
                : en.carrier.verificationNoticeTitle}
          </Text>
          <Text style={styles.noticeBody}>
            {verification === 'verified'
              ? en.carrier.verifiedNoticeMessage
              : verification === 'rejected'
                ? en.carrier.rejectedNoticeMessage
                : en.carrier.verificationNoticeMessage}
          </Text>
        </View>

        <Button
          label={en.carrier.openVerification}
          variant="secondary"
          onPress={() => router.push('/(carrier)/verification')}
        />
      </View>

      <View style={styles.card}>
        {confirmSignOut ? (
          <>
            <Text style={styles.section}>{en.carrier.profileLogOutTitle}</Text>
            <Text style={styles.muted}>{en.carrier.profileLogOutMessage}</Text>
            <Button label={en.auth.signOut} variant="brand" onPress={() => void onSignOut()} />
            <Button label={en.carrier.profileStay} variant="secondary" onPress={() => setConfirmSignOut(false)} />
          </>
        ) : (
          <Button label={en.auth.signOut} variant="secondary" onPress={() => setConfirmSignOut(true)} />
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
