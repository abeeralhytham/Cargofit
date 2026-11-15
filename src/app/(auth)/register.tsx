import { t } from '@/lib/i18n'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { AuthBackdrop } from '../../components/auth/AuthBackdrop'
import { AuthField } from '@/components/auth/AuthField'
import { gccCountries, normalizeGccPhone, readAuthRole, type GccDial } from '@/components/auth/auth-role'
import { useDashboardRedirect } from '@/components/auth/use-dashboard-redirect'
import { PhoneField } from '@/components/auth/PhoneField'
import { BackButton } from '@/components/shared/BackButton'
import { mockSignInDelay } from '@/lib/mock-auth'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

/**
 * UC-01. full_name, phone, and role go in signUp options.data.
 * handle_new_user reads those three and accepts only customer or carrier.
 * The license stays in auth user metadata. profiles has no license column.
 * carrier_verified stays false until an admin sets it true.
 *
 * When Supabase is not configured, registration uses a local mock session only.
 */
export default function RegisterScreen() {
  const { authMessage, enterLocalSession } = useAuth()
  const params = useLocalSearchParams<{ role?: string | string[] }>()
  const role = readAuthRole(params.role)
  useDashboardRedirect()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [dial, setDial] = useState<GccDial>(gccCountries[0].dial)
  const [license, setLicense] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const useMockRegister = !isSupabaseConfigured

  useEffect(() => {
    if (!role) {
      router.replace('/welcome')
    }
  }, [role])

  function validateForm(): string | null {
    const formattedPhone = normalizeGccPhone(phone, dial)
    if (fullName.trim() === '') {
      return t('auth.enterName')
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return t('auth.invalidEmail')
    }
    if (!formattedPhone) {
      return t('auth.invalidPhone')
    }
    if (password.length < 6) {
      return t('auth.shortPassword')
    }
    if (password !== confirmPassword) {
      return t('auth.passwordMismatch')
    }
    if (role === 'carrier' && license.trim().length < 3) {
      return t('auth.missingLicense')
    }
    return null
  }

  async function onSubmit() {
    if (!role) {
      return
    }
    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      setInfo(null)
      return
    }

    const formattedPhone = normalizeGccPhone(phone, dial)
    if (!formattedPhone) {
      setError(t('auth.invalidPhone'))
      setInfo(null)
      return
    }

    setSubmitting(true)
    setError(null)
    setInfo(null)

    if (useMockRegister) {
      await mockSignInDelay(450)
      enterLocalSession({
        role,
        fullName: fullName.trim(),
        phone: formattedPhone,
        email: email.trim().toLowerCase(),
        transportLicense: role === 'carrier' ? license.trim() : '',
        account_status: 'active',
        carrierVerified: role !== 'carrier',
        carrierVerificationStatus: role === 'carrier' ? 'pending' : 'verified',
      })
      setSubmitting(false)
      setInfo(t('auth.mockRegisterSuccess'))
      return
    }

    if (!supabase) {
      setSubmitting(false)
      return
    }

    const { data, error: signError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: formattedPhone,
          role,
          ...(role === 'carrier'
            ? { transport_license: license.trim(), carrier_verified: false }
            : {}),
        },
      },
    })
    setSubmitting(false)
    if (signError) {
      setError(signError.message)
      return
    }
    if (!data.session) {
      setInfo(t('auth.checkEmail'))
    }
  }

  if (!role) {
    return null
  }

  const hint = role === 'carrier' ? t('auth.carrierHint') : t('auth.customerHint')
  const submitDisabled = submitting

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <AuthBackdrop />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <BackButton label={t('auth.changeAccount')} onPress={() => router.replace('/welcome')} />

          <Text style={styles.title}>{t('auth.registerTitle')}</Text>
          <Text style={styles.hint}>{hint}</Text>
          <Text style={styles.switchRow}>
            {t('auth.alreadyAccount')}{' '}
            <Text style={styles.switchLink} onPress={() => router.replace(`/(auth)/login?role=${role}`)}>
              {t('auth.signIn')}
            </Text>
          </Text>

          {useMockRegister ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{t('preview.notice')}</Text>
            </View>
          ) : null}

          <AuthField
            label={t('auth.fullName')}
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
          />
          <AuthField
            label={t('auth.email')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
          <PhoneField value={phone} onChangeText={setPhone} dial={dial} onDialChange={setDial} />
          {role === 'carrier' ? (
            <>
              <AuthField label={t('auth.license')} value={license} onChangeText={setLicense} />
              <Text style={styles.fieldHint}>{t('auth.licenseRequiredHint')}</Text>
            </>
          ) : null}
          <AuthField
            label={t('auth.password')}
            value={password}
            onChangeText={setPassword}
            secure
          />
          <AuthField
            label={t('auth.confirmPassword')}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secure
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {info ? <Text style={styles.info}>{info}</Text> : null}
          {authMessage ? <Text style={styles.error}>{authMessage}</Text> : null}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: submitDisabled }}
            disabled={submitDisabled}
            onPress={() => void onSubmit()}
            style={({ pressed }) => [
              styles.action,
              pressed && !submitDisabled ? styles.pressed : null,
              submitDisabled ? styles.disabled : null,
            ]}
          >
            <Text style={styles.actionLabel}>{t('auth.createAccount')}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  fill: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  title: {
    color: colors.petrol,
    fontSize: 34,
    fontWeight: '700',
  },
  hint: {
    color: '#5E7A80',
    fontSize: 16,
    marginTop: -spacing.sm,
  },
  fieldHint: {
    color: '#5E7A80',
    fontSize: 13,
    marginTop: -spacing.sm,
  },
  switchRow: {
    color: '#5E7A80',
    fontSize: 15,
  },
  switchLink: {
    color: colors.petrol,
    fontWeight: '800',
  },
  notice: {
    backgroundColor: colors.lime,
    borderRadius: 16,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  noticeText: {
    color: colors.petrol,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  info: {
    color: colors.success,
    fontSize: 13,
    fontWeight: '600',
  },
  action: {
    minHeight: 54,
    borderRadius: 27,
    backgroundColor: colors.petrol,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  actionLabel: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.45,
  },
})
