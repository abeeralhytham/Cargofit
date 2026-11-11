import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { AuthBackdrop } from '@/components/auth/AuthBackdrop'
import { AuthField } from '@/components/auth/AuthField'
import { readAuthRole } from '@/components/auth/auth-role'
import { BackButton } from '@/components/shared/BackButton'
import { en } from '@/lib/i18n/en'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

/**
 * UC-02. A suspended account or an admin is signed out by AuthProvider,
 * which sets authMessage. The role was chosen on the first screen.
 */
export default function LoginScreen() {
  const { authMessage } = useAuth()
  const params = useLocalSearchParams<{ role?: string | string[] }>()
  const role = readAuthRole(params.role)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const fieldsLocked = !isSupabaseConfigured
  const signInDisabled = fieldsLocked || submitting || role === null

  useEffect(() => {
    if (!role) {
      router.replace('/welcome')
    }
  }, [role])

  async function onSubmit() {
    if (!supabase || !role) {
      return
    }
    if (email.trim() === '' || password === '') {
      setError(en.auth.missingLogin)
      return
    }
    setSubmitting(true)
    setError(null)
    const { error: signError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setSubmitting(false)
    if (signError) {
      setError(signError.message)
    }
  }

  if (!role) {
    return null
  }

  const hint = role === 'carrier' ? en.auth.carrierHint : en.auth.customerHint

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <AuthBackdrop />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <BackButton label={en.auth.changeAccount} onPress={() => router.replace('/welcome')} />

          <View accessibilityRole="image" accessibilityLabel="CARGOFIT" style={styles.logoFrame}>
            <Image
              source={require('../../../assets/images/logo-text.svg')}
              style={styles.logo}
              contentFit="fill"
            />
          </View>

          <Text style={styles.title}>{en.auth.loginTitle}</Text>
          <Text style={styles.hint}>{hint}</Text>
          <Text style={styles.switchRow}>
            {en.auth.needAccountPrompt}{' '}
            <Text style={styles.switchLink} onPress={() => router.push(`/(auth)/register?role=${role}`)}>
              {en.auth.signUp}
            </Text>
          </Text>

          {fieldsLocked ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{en.preview.notice}</Text>
            </View>
          ) : null}

          <AuthField
            label={en.auth.email}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
          <AuthField
            label={en.auth.password}
            value={password}
            onChangeText={setPassword}
            secure
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {authMessage ? <Text style={styles.error}>{authMessage}</Text> : null}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: signInDisabled }}
            disabled={signInDisabled}
            onPress={() => void onSubmit()}
            style={({ pressed }) => [styles.action, pressed && !signInDisabled ? styles.pressed : null, signInDisabled ? styles.disabled : null]}
          >
            <Text style={styles.actionLabel}>{en.auth.signIn}</Text>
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
