import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Screen } from '@/components/ui/Screen'
import { TextField } from '@/components/ui/TextField'
import { en } from '@/lib/i18n/en'
import { canUsePreview, type PreviewRole } from '@/lib/preview'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { spacing } from '@/theme/spacing'
import { text } from '@/theme/typography'

/**
 * UC-01. full_name, phone, and role go in signUp options.data.
 * handle_new_user reads raw_user_meta_data and accepts only customer or carrier.
 */
export default function RegisterScreen() {
  const { authMessage, enterPreview } = useAuth()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<PreviewRole>('customer')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const showPreview = canUsePreview()
  const fieldsLocked = !isSupabaseConfigured

  async function onSubmit() {
    if (!supabase) {
      return
    }
    if (fullName.trim() === '' || phone.trim() === '' || email.trim() === '' || password === '') {
      setError(en.auth.missingRegister)
      setInfo(null)
      return
    }
    setSubmitting(true)
    setError(null)
    setInfo(null)
    const { data, error: signError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          role,
        },
      },
    })
    setSubmitting(false)
    if (signError) {
      setError(signError.message)
      return
    }
    if (!data.session) {
      setInfo(en.auth.checkEmail)
    }
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={text.title}>{en.auth.registerTitle}</Text>
        {fieldsLocked ? (
          <Card>
            <Text style={text.body}>{en.preview.notice}</Text>
          </Card>
        ) : null}
        <TextField
          label={en.auth.fullName}
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          editable={!fieldsLocked}
        />
        <TextField
          label={en.auth.phone}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          editable={!fieldsLocked}
        />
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
        <Text style={text.caption}>{en.auth.role}</Text>
        <View style={styles.roles}>
          <View style={styles.role}>
            <Button
              label={en.auth.customer}
              variant={role === 'customer' ? 'primary' : 'secondary'}
              onPress={() => setRole('customer')}
              disabled={fieldsLocked}
            />
          </View>
          <View style={styles.role}>
            <Button
              label={en.auth.carrier}
              variant={role === 'carrier' ? 'primary' : 'secondary'}
              onPress={() => setRole('carrier')}
              disabled={fieldsLocked}
            />
          </View>
        </View>
        {error ? <Text style={text.error}>{error}</Text> : null}
        {info ? <Text style={text.info}>{info}</Text> : null}
        {authMessage ? <Text style={text.error}>{authMessage}</Text> : null}
        <Button
          label={en.auth.createAccount}
          onPress={() => void onSubmit()}
          disabled={fieldsLocked || submitting}
        />
        {showPreview ? (
          <>
            <Button label={en.preview.asCustomer} variant="secondary" onPress={() => enterPreview('customer')} />
            <Button label={en.preview.asCarrier} variant="secondary" onPress={() => enterPreview('carrier')} />
          </>
        ) : null}
        <Pressable onPress={() => router.push('/(auth)/login')}>
          <Text style={[text.info, styles.link]}>{en.auth.haveAccount}</Text>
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
    paddingBottom: spacing.lg,
  },
  roles: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  role: {
    flex: 1,
  },
  link: {
    textAlign: 'center',
  },
})
