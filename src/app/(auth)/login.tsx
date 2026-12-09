import { t } from '@/lib/i18n'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { AuthBackdrop } from '../../components/auth/AuthBackdrop'
import { AuthField } from '@/components/auth/AuthField'
import { readAuthRole } from '@/components/auth/auth-role'
import { useDashboardRedirect } from '@/components/auth/use-dashboard-redirect'
import { BackButton } from '@/components/shared/BackButton'
import { mockSignInDelay, signInWithMock } from '@/lib/mock-auth'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

/**
 * Sign in.
 * With Supabase keys: auth.signInWithPassword. The provider loads the profiles row.
 * Without keys: demo accounts in src/lib/mock-auth.ts via enterLocalSession.
 * Forgot password stays on this screen until that step. Sign up stays in register.tsx.
 */
export default function LoginScreen() {
  const { authMessage, enterLocalSession, profile } = useAuth()
  const params = useLocalSearchParams<{ role?: string | string[] }>()
  const role = readAuthRole(params.role)
  const profileRef = useRef(profile)
  profileRef.current = profile
  const pendingRoleNotice = useRef(false)

  useEffect(() => {
    if (!pendingRoleNotice.current) {
      return
    }
    const actual = profile?.role
    if (actual !== 'customer' && actual !== 'carrier') {
      return
    }
    pendingRoleNotice.current = false
    if (role && actual !== role) {
      Alert.alert(actual === 'carrier' ? t('auth.signedInAsCarrier') : t('auth.signedInAsCustomer'))
    }
  }, [profile, role])

  useDashboardRedirect()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [mode, setMode] = useState<'login' | 'forgot' | 'suspended'>('login')
  const [resetEmail, setResetEmail] = useState('')
  const [resetSent, setResetSent] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [resetError, setResetError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!role) {
      router.replace('/welcome')
    }
  }, [role])

  function validateEmail(value: string): string | null {
    if (value.trim() === '' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
      return t('auth.invalidEmail')
    }
    return null
  }

  async function onSubmit() {
    if (!role || submitting) {
      return
    }
    const nextEmailError = validateEmail(email)
    const nextPasswordError = password === '' ? t('auth.passwordRequired') : null
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setFormError(null)
    if (nextEmailError || nextPasswordError) {
      return
    }

    // rememberMe is UI-only and is not persisted yet.
    void rememberMe
    setSubmitting(true)
    try {
      if (!isSupabaseConfigured) {
        await mockSignInDelay()
        const result = signInWithMock(email, password, role)
        if (!result.ok) {
          if (result.reason === 'suspended') {
            setFormError(null)
            setMode('suspended')
            return
          }
          setFormError(
            result.reason === 'role_mismatch' ? t('auth.demoRoleMismatch') : t('auth.invalidDemoCredentials'),
          )
          return
        }
        enterLocalSession({
          role: result.account.role,
          fullName: result.account.fullName,
          phone: result.account.phone,
          email: result.account.email,
          transportLicense: result.account.transportLicense,
          account_status: result.account.account_status,
          carrierVerified: result.account.carrierVerified,
          carrierVerificationStatus: result.account.carrierVerificationStatus,
        })
        return
      }

      if (!supabase) {
        return
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        console.error(error)
        const raw = error.message.trim()
        setFormError(raw === 'Invalid login credentials' ? t('auth.invalidCredentials') : t('common.actionFailed'))
        return
      }
      pendingRoleNotice.current = true
      const actual = profileRef.current?.role
      if (actual === 'customer' || actual === 'carrier') {
        pendingRoleNotice.current = false
        if (actual !== role) {
          Alert.alert(actual === 'carrier' ? t('auth.signedInAsCarrier') : t('auth.signedInAsCustomer'))
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  function onForgotSubmit() {
    const nextError = validateEmail(resetEmail)
    setResetError(nextError)
    if (nextError) {
      setResetSent(false)
      return
    }
    setResetError(null)
    setResetSent(true)
  }

  if (!role) {
    return null
  }

  const hint = role === 'carrier' ? t('auth.carrierHint') : t('auth.customerHint')
  const signInDisabled = submitting

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <AuthBackdrop />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <BackButton
            label={mode === 'login' ? t('auth.changeAccount') : t('auth.backToLogin')}
            onPress={() => {
              if (mode === 'forgot' || mode === 'suspended') {
                setMode('login')
                setResetSent(false)
                setResetError(null)
                setFormError(null)
                return
              }
              router.replace('/welcome')
            }}
          />

          <View accessibilityRole="image" accessibilityLabel="Cargofit" style={styles.logoFrame}>
            <Image
              source={require('../../../assets/images/logo-text.svg')}
              style={styles.logo}
              contentFit="fill"
            />
          </View>

          {mode === 'login' ? (
            <>
              <Text style={styles.title}>{t('auth.welcomeBack')}</Text>
              <Text style={styles.hint}>
                {t('auth.welcomeBackHint')} {hint}
              </Text>
              <Text style={styles.switchRow}>
                {t('auth.needAccountPrompt')}{' '}
                <Text style={styles.switchLink} onPress={() => router.push(`/(auth)/register?role=${role}`)}>
                  {t('auth.signUp')}
                </Text>
              </Text>

              <View style={styles.card}>
                <AuthField
                  label={t('auth.email')}
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value)
                    setEmailError(null)
                    setFormError(null)
                  }}
                  keyboardType="email-address"
                />
                {emailError ? <Text style={styles.error}>{emailError}</Text> : null}

                <AuthField
                  label={t('auth.password')}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value)
                    setPasswordError(null)
                    setFormError(null)
                  }}
                  secure
                />
                {passwordError ? <Text style={styles.error}>{passwordError}</Text> : null}

                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: rememberMe }}
                    onPress={() => setRememberMe((current) => !current)}
                    style={styles.remember}
                  >
                    <View style={[styles.checkbox, rememberMe ? styles.checkboxOn : null]}>
                      {rememberMe ? <Text style={styles.checkMark}>✓</Text> : null}
                    </View>
                    <Text style={styles.rememberLabel}>{t('auth.rememberMe')}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setMode('forgot')
                      setResetEmail(email)
                      setResetSent(false)
                      setResetError(null)
                    }}
                  >
                    <Text style={styles.forgot}>{t('auth.forgotPassword')}</Text>
                  </Pressable>
                </View>

                {formError ? <Text style={styles.error}>{formError}</Text> : null}
                {authMessage ? <Text style={styles.error}>{authMessage}</Text> : null}

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: signInDisabled }}
                  disabled={signInDisabled}
                  onPress={() => void onSubmit()}
                  style={({ pressed }) => [
                    styles.action,
                    pressed && !signInDisabled ? styles.pressed : null,
                    signInDisabled ? styles.disabled : null,
                  ]}
                >
                  <Text style={styles.actionLabel}>
                    {submitting ? t('auth.signingIn') : t('auth.signIn')}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : null}

          {mode === 'forgot' ? (
            <>
              <Text style={styles.title}>{t('auth.forgotPasswordTitle')}</Text>
              <Text style={styles.hint}>{t('auth.forgotPasswordHint')}</Text>

              <View style={styles.card}>
                <AuthField
                  label={t('auth.email')}
                  value={resetEmail}
                  onChangeText={(value) => {
                    setResetEmail(value)
                    setResetError(null)
                    setResetSent(false)
                  }}
                  keyboardType="email-address"
                />
                {resetError ? <Text style={styles.error}>{resetError}</Text> : null}
                {resetSent ? <Text style={styles.success}>{t('auth.forgotPasswordSent')}</Text> : null}

                <Pressable
                  accessibilityRole="button"
                  onPress={onForgotSubmit}
                  style={({ pressed }) => [styles.action, pressed ? styles.pressed : null]}
                >
                  <Text style={styles.actionLabel}>{t('auth.forgotPasswordSend')}</Text>
                </Pressable>
              </View>
            </>
          ) : null}

          {mode === 'suspended' ? (
            <>
              <Text style={styles.title}>{t('auth.accountSuspendedTitle')}</Text>
              <Text style={styles.hint}>{t('auth.accountSuspendedMessage')}</Text>
              <View style={styles.card}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setMode('login')
                    setPassword('')
                    setFormError(null)
                  }}
                  style={({ pressed }) => [styles.action, pressed ? styles.pressed : null]}
                >
                  <Text style={styles.actionLabel}>{t('auth.backToLogin')}</Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.ice,
  },
  fill: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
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
    fontSize: 34,
    fontWeight: '700',
  },
  hint: {
    color: '#5E7A80',
    fontSize: 16,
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: '#E6EEF0',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  remember: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.petrol,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkboxOn: {
    backgroundColor: colors.lime,
    borderColor: colors.petrol,
  },
  checkMark: {
    color: colors.petrol,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 16,
  },
  rememberLabel: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '600',
  },
  forgot: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '700',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
    marginTop: -spacing.sm,
  },
  success: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '600',
  },
  action: {
    minHeight: 54,
    borderRadius: 27,
    backgroundColor: colors.petrol,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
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
    opacity: 0.55,
  },
})
