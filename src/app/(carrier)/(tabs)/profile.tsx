import { en } from '@/lib/i18n/en'
import { StyleSheet, Text, View } from 'react-native'

import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/Button'
import { Screen } from '@/components/ui/Screen'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { text } from '@/theme/typography'

/** Signed-in carrier profile and sign out. Verification status is local for mock login. */
export default function CarrierProfileScreen() {
  const { profile, session, signOut } = useAuth()
  const pendingVerification = profile?.role === 'carrier' && !profile.carrierVerified

  return (
    <Screen backgroundColor={colors.ice} bottomInset={108}>
      <Text style={text.title}>{en.profile.title}</Text>
      <View style={styles.card}>
        <Text style={styles.name}>{profile?.full_name}</Text>
        <View style={styles.badges}>
          {profile ? <StatusBadge kind="role" value={profile.role} /> : null}
          {profile ? <StatusBadge kind="account" value={profile.account_status} /> : null}
        </View>
        {session?.user.email ? (
          <>
            <Text style={text.caption}>{en.profile.email}</Text>
            <Text style={text.body}>{session.user.email}</Text>
          </>
        ) : null}
        {profile?.phone ? (
          <>
            <Text style={text.caption}>{en.profile.phone}</Text>
            <Text style={text.body}>{profile.phone}</Text>
          </>
        ) : null}
        <Text style={text.caption}>{en.carrier.verificationLabel}</Text>
        <Text style={styles.verification}>
          {pendingVerification ? en.carrier.pendingVerification : en.carrier.verifiedStatus}
        </Text>
        {pendingVerification ? (
          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>{en.carrier.verificationNoticeTitle}</Text>
            <Text style={styles.noticeBody}>{en.carrier.verificationNoticeMessage}</Text>
          </View>
        ) : null}
      </View>
      <Button label={en.auth.signOut} variant="secondary" onPress={() => void signOut()} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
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
  verification: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '600',
  },
  notice: {
    marginTop: spacing.xs,
    backgroundColor: colors.ice,
    borderRadius: 16,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.lime,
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
