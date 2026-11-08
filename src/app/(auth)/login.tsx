import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Screen } from '@/components/ui/Screen'
import { TextField } from '@/components/ui/TextField'
import { en } from '@/lib/i18n/en'
import { canUsePreview } from '@/lib/preview'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { spacing } from '@/theme/spacing'
import { text } from '@/theme/typography'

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

  return (
    <Screen edges={['top', 'bottom']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={text.title}>{en.auth.loginTitle}</Text>
        {fieldsLocked ? (
          <Card>
            <Text style={text.body}>{en.preview.notice}</Text>
          </Card>
        ) : null}
        <TextField
          label={en.auth.email}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!fieldsLocked}
        />
        <TextField
          label={en.auth.password}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          editable={!fieldsLocked}
        />
        {error ? <Text style={text.error}>{error}</Text> : null}
        {authMessage ? <Text style={text.error}>{authMessage}</Text> : null}
        <Button
          label={en.auth.signIn}
          onPress={() => void onSubmit()}
          disabled={fieldsLocked || submitting}
        />
        {showPreview ? (
          <>
            <Button label={en.preview.asCustomer} variant="secondary" onPress={() => enterPreview('customer')} />
            <Button label={en.preview.asCarrier} variant="secondary" onPress={() => enterPreview('carrier')} />
          </>
        ) : null}
        <Pressable onPress={() => router.push('/(auth)/register')}>
          <Text style={[text.info, styles.link]}>{en.auth.needAccount}</Text>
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
    gap: spacing.md,
  },
  link: {
    textAlign: 'center',
  },
})
