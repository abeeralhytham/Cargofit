import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/ui/Screen'
import { TextField } from '@/components/ui/TextField'
import { en } from '@/lib/i18n/en'
import { canUsePreview } from '@/lib/preview'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

/**
 * UC-02. A suspended account or an admin is signed out by AuthProvider,
 * which sets authMessage.
 */
export default function LoginScreen() {
  const { authMessage, enterPreview } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const showPreview = canUsePreview()
  const fieldsLocked = !isSupabaseConfigured

  async function onSubmit() {
    if (!supabase) {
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

  const signInDisabled = fieldsLocked || submitting

  return (
    <Screen edges={['top', 'bottom']} backgroundColor={colors.ice}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <View style={styles.mark}>
            <Text style={styles.markLabel}>CF</Text>
          </View>
          <Text style={styles.wordmark}>CARGOFIT</Text>
          <Text style={styles.title}>{en.auth.loginTitle}</Text>
          <Text style={styles.subtitle}>{en.auth.loginSubtitle}</Text>
        </View>

        <View style={styles.card}>
          {fieldsLocked ? (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>{en.preview.notice}</Text>
            </View>
          ) : null}
          <TextField
            label={en.auth.email}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!fieldsLocked}
            appearance="brand"
          />
          <TextField
            label={en.auth.password}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            editable={!fieldsLocked}
            appearance="brand"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {authMessage ? <Text style={styles.error}>{authMessage}</Text> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: signInDisabled }}
            disabled={signInDisabled}
            onPress={() => void onSubmit()}
            style={({ pressed }) => [
              styles.signIn,
              pressed && !signInDisabled ? styles.pressed : null,
              signInDisabled ? styles.disabled : null,
            ]}
          >
            <Text style={styles.signInLabel}>{en.auth.signIn}</Text>
          </Pressable>
        </View>

        {showPreview ? (
          <View style={styles.preview}>
            <Pressable
              accessibilityRole="button"
              onPress={() => enterPreview('customer')}
              style={({ pressed }) => [styles.previewCustomer, pressed ? styles.pressed : null]}
            >
              <Text style={styles.previewCustomerLabel}>{en.preview.asCustomer}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => enterPreview('carrier')}
              style={({ pressed }) => [styles.previewCarrier, pressed ? styles.pressed : null]}
            >
              <Text style={styles.previewCarrierLabel}>{en.preview.asCarrier}</Text>
            </Pressable>
          </View>
        ) : null}

        <Pressable accessibilityRole="link" onPress={() => router.push('/(auth)/register')}>
          <Text style={styles.link}>{en.auth.needAccount}</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  brand: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  mark: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
    marginBottom: spacing.sm,
  },
  markLabel: {
    color: colors.petrol,
    fontSize: 22,
    fontWeight: '800',
  },
  wordmark: {
    color: colors.petrol,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: {
    color: colors.petrol,
    fontSize: 32,
    fontWeight: '700',
  },
  subtitle: {
    color: '#5E7A80',
    fontSize: 15,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    padding: spacing.md,
    gap: spacing.md,
  },
  notice: {
    backgroundColor: colors.lime,
    borderRadius: 16,
    paddingVertical: spacing.sm,
    paddingStart: spacing.md,
    paddingEnd: spacing.md,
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
  signIn: {
    borderRadius: 18,
    backgroundColor: colors.lime,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  signInLabel: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  preview: {
    gap: spacing.sm,
  },
  previewCustomer: {
    borderRadius: 18,
    backgroundColor: colors.petrol,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  previewCustomerLabel: {
    color: colors.lime,
    fontSize: 15,
    fontWeight: '700',
  },
  previewCarrier: {
    borderRadius: 18,
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  previewCarrierLabel: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
  link: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.45,
  },
})
