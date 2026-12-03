import { t } from '@/lib/i18n'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { AuthBackdrop } from '../../components/auth/AuthBackdrop'
import type { AuthRole } from '@/components/auth/auth-role'
import { useDashboardRedirect } from '@/components/auth/use-dashboard-redirect'
import { canUsePreview } from '@/lib/preview'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

const roles = [
  {
    role: 'customer' as const,
    title: t('auth.customer'),
    hint: t('auth.customerHint'),
    icon: { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' } as const,
  },
  {
    role: 'carrier' as const,
    title: t('auth.carrier'),
    hint: t('auth.carrierHint'),
    icon: { ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' } as const,
  },
]

export default function ChooseRoleScreen() {
  const { enterPreview } = useAuth()
  const showPreview = canUsePreview()
  useDashboardRedirect()

  function openRole(role: AuthRole) {
    router.push(`/(auth)/login?role=${role}`)
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <AuthBackdrop watermark={false} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View accessibilityRole="image" accessibilityLabel="Cargofit" style={styles.logoFrame}>
          <Image
            source={require('../../../assets/images/logo-text.svg')}
            style={styles.logo}
            contentFit="fill"
          />
        </View>
        <Text style={styles.title}>{t('auth.welcomeTitle')}</Text>
        <Text style={styles.subtitle}>{t('auth.welcomeSubtitle')}</Text>
        <View style={styles.cards}>
          {roles.map((item) => (
            <Pressable
              key={item.role}
              accessibilityRole="button"
              onPress={() => openRole(item.role)}
              style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}
            >
              <View style={styles.icon}>
                <SymbolView name={item.icon} tintColor={colors.petrol} size={22} />
              </View>
              <View style={styles.copy}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardHint}>{item.hint}</Text>
              </View>
              <SymbolView
                name={{ ios: 'chevron.forward', android: 'chevron_right', web: 'chevron_right' }}
                tintColor={colors.petrol}
                size={16}
              />
            </Pressable>
          ))}
        </View>
        {showPreview ? (
          <View style={styles.preview}>
            <Pressable
              accessibilityRole="button"
              onPress={() => enterPreview('customer')}
              style={({ pressed }) => [styles.previewCustomer, pressed ? styles.pressed : null]}
            >
              <Text style={styles.previewCustomerLabel}>{t('preview.asCustomer')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => enterPreview('carrier')}
              style={({ pressed }) => [styles.previewCarrier, pressed ? styles.pressed : null]}
            >
              <Text style={styles.previewCarrierLabel}>{t('preview.asCarrier')}</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  logoFrame: {
    width: 228,
    height: 78,
    alignSelf: 'center',
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  logo: {
    width: 305,
    height: 305,
    marginLeft: -39,
    marginTop: -120,
  },
  title: {
    color: colors.petrol,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  subtitle: {
    color: '#5E7A80',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  cards: {
    gap: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#E6EEF0',
    shadowColor: colors.petrol,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    color: colors.petrol,
    fontSize: 18,
    fontWeight: '700',
  },
  cardHint: {
    color: '#5E7A80',
    fontSize: 14,
  },
  pressed: {
    opacity: 0.9,
  },
  preview: {
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  previewCustomer: {
    minHeight: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
  },
  previewCustomerLabel: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
  previewCarrier: {
    minHeight: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#E3EAED',
  },
  previewCarrierLabel: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
})
