import { t } from '@/lib/i18n'
import { useEffect, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native'

import { LanguageSettings } from '@/components/shared/LanguageSettings'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { TextField } from '@/components/ui/TextField'
import { loadLocalCustomerProfile, saveLocalCustomerProfile, type LocalCustomerProfile } from '@/lib/preview-profile'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { text } from '@/theme/typography'

type Phase = 'loading' | 'ready' | 'empty'

type ProfileErrors = {
  fullName?: string
  email?: string
  phone?: string
}

type PasswordErrors = {
  form?: string
  next?: string
  confirm?: string
}

const emptyProfile: LocalCustomerProfile = { fullName: '', email: '', phone: '' }

function initials(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] ?? ''
  return first.slice(0, 1).toUpperCase()
}

function validateProfile(draft: LocalCustomerProfile): ProfileErrors {
  const errors: ProfileErrors = {}
  if (!draft.fullName.trim()) {
    errors.fullName = t('customer.profileNameRequired')
  }
  if (!draft.email.trim()) {
    errors.email = t('customer.profileEmailRequired')
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
    errors.email = t('customer.profileEmailInvalid')
  }
  const digits = draft.phone.replace(/\D/g, '')
  if (!draft.phone.trim()) {
    errors.phone = t('customer.profilePhoneRequired')
  } else if (digits.length < 8) {
    errors.phone = t('customer.profilePhoneInvalid')
  }
  return errors
}

export function CustomerProfile() {
  const { profile, session, signOut } = useAuth()
  const profileId = profile?.id ?? ''
  const baseName = profile?.full_name ?? ''
  const basePhone = profile?.phone ?? ''
  const baseEmail = session?.user.email ?? ''
  const profileKey = profileId || 'none'
  const [phase, setPhase] = useState<Phase>(profileId ? 'loading' : 'empty')
  const [seenKey, setSeenKey] = useState(profileKey)
  const [view, setView] = useState<LocalCustomerProfile>(emptyProfile)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<LocalCustomerProfile>(emptyProfile)
  const [errors, setErrors] = useState<ProfileErrors>({})
  const [notice, setNotice] = useState<string | null>(null)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [nextPassword, setNextPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({})
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null)
  const [confirmSignOut, setConfirmSignOut] = useState(false)

  if (seenKey !== profileKey) {
    setSeenKey(profileKey)
    setPhase(profileId ? 'loading' : 'empty')
    setView(emptyProfile)
    setEditing(false)
    setDraft(emptyProfile)
    setErrors({})
    setNotice(null)
    setPasswordOpen(false)
    setConfirmSignOut(false)
    setPasswordNotice(null)
  }

  useEffect(() => {
    if (!profileId) {
      return
    }
    let active = true
    void loadLocalCustomerProfile(profileId, {
      fullName: baseName,
      email: baseEmail,
      phone: basePhone,
    }).then((row) => {
      if (!active) {
        return
      }
      setView(row)
      setPhase('ready')
    })
    return () => {
      active = false
    }
  }, [profileId, baseName, baseEmail, basePhone])

  function beginEdit() {
    setDraft(view)
    setErrors({})
    setNotice(null)
    setEditing(true)
  }

  function cancelEdit() {
    setDraft(view)
    setErrors({})
    setEditing(false)
  }

  function saveEdit() {
    const nextErrors = validateProfile(draft)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0 || !profileId) {
      setNotice(null)
      return
    }
    const stored = saveLocalCustomerProfile(profileId, draft)
    setView(stored)
    setDraft(stored)
    setEditing(false)
    setNotice(t('customer.profileSaved'))
  }

  function closePassword() {
    setPasswordOpen(false)
    setCurrentPassword('')
    setNextPassword('')
    setConfirmPassword('')
    setPasswordErrors({})
  }

  function checkPassword() {
    const nextErrors: PasswordErrors = {}
    if (!currentPassword.trim() || !nextPassword.trim() || !confirmPassword.trim()) {
      nextErrors.form = t('customer.profilePasswordRequired')
    }
    if (nextPassword.trim() && nextPassword.trim().length < 6) {
      nextErrors.next = t('customer.profilePasswordShort')
    }
    if (nextPassword.trim() && confirmPassword.trim() && nextPassword !== confirmPassword) {
      nextErrors.confirm = t('customer.profilePasswordMismatch')
    }
    setPasswordErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setPasswordNotice(null)
      return
    }
    closePassword()
    setPasswordNotice(t('customer.profilePasswordChecked'))
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{t('profile.title')}</Text>

      {phase === 'loading' ? (
        <View style={styles.card}>
          <ActivityIndicator color={colors.petrol} />
          <Text style={styles.muted}>{t('customer.profileLoading')}</Text>
        </View>
      ) : null}

      {phase === 'empty' ? (
        <View style={styles.card}>
          <EmptyState title={t('customer.profileEmptyTitle')} message={t('customer.profileEmptyMessage')} />
        </View>
      ) : null}

      {phase === 'ready' ? (
        <View style={styles.card}>
          <View style={styles.identity}>
            <View style={styles.avatar}>
              <Text style={styles.avatarLabel}>{initials(editing ? draft.fullName : view.fullName) || '?'}</Text>
            </View>
            <View style={styles.identityCopy}>
              <Text style={styles.name}>{editing ? draft.fullName.trim() || t('profile.title') : view.fullName}</Text>
              {profile ? <StatusBadge kind="role" value={profile.role} /> : null}
            </View>
          </View>

          {editing ? (
            <>
              <TextField
                label={t('auth.fullName')}
                value={draft.fullName}
                onChangeText={(fullName) => setDraft((current) => ({ ...current, fullName }))}
                autoCapitalize="words"
                appearance="brand"
              />
              {errors.fullName ? <Text style={text.error}>{errors.fullName}</Text> : null}
              <TextField
                label={t('profile.email')}
                value={draft.email}
                onChangeText={(email) => setDraft((current) => ({ ...current, email }))}
                keyboardType="email-address"
                autoCapitalize="none"
                appearance="brand"
              />
              {errors.email ? <Text style={text.error}>{errors.email}</Text> : null}
              <TextField
                label={t('profile.phone')}
                value={draft.phone}
                onChangeText={(phone) => setDraft((current) => ({ ...current, phone }))}
                keyboardType="phone-pad"
                appearance="brand"
              />
              {errors.phone ? <Text style={text.error}>{errors.phone}</Text> : null}
              <Button label={t('customer.profileSave')} variant="brand" onPress={saveEdit} />
              <Button label={t('customer.profileCancel')} variant="secondary" onPress={cancelEdit} />
            </>
          ) : (
            <>
              <ProfileLine label={t('profile.email')} value={view.email} />
              <ProfileLine label={t('profile.phone')} value={view.phone} />
              <Button label={t('customer.profileEdit')} variant="brand" onPress={beginEdit} />
            </>
          )}
          {notice ? <Text style={styles.note}>{notice}</Text> : null}
        </View>
      ) : null}

      {phase === 'ready' ? (
        <View style={styles.card}>
          <Text style={styles.section}>{t('customer.profileSettings')}</Text>
          <LanguageSettings
            onOpen={() => {
              closePassword()
              setConfirmSignOut(false)
            }}
          />
          {passwordOpen ? (
            <>
              <Text style={styles.muted}>{t('customer.profilePasswordHint')}</Text>
              <TextField
                label={t('customer.profileCurrentPassword')}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry
                autoCapitalize="none"
                appearance="brand"
              />
              <TextField
                label={t('customer.profileNewPassword')}
                value={nextPassword}
                onChangeText={setNextPassword}
                secureTextEntry
                autoCapitalize="none"
                appearance="brand"
              />
              {passwordErrors.next ? <Text style={text.error}>{passwordErrors.next}</Text> : null}
              <TextField
                label={t('customer.profileConfirmPassword')}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                autoCapitalize="none"
                appearance="brand"
              />
              {passwordErrors.confirm ? <Text style={text.error}>{passwordErrors.confirm}</Text> : null}
              {passwordErrors.form ? <Text style={text.error}>{passwordErrors.form}</Text> : null}
              <Button label={t('customer.profileSave')} variant="brand" onPress={checkPassword} />
              <Button label={t('customer.profileCancel')} variant="secondary" onPress={closePassword} />
            </>
          ) : (
            <Button
              label={t('customer.profileChangePassword')}
              variant="secondary"
              onPress={() => {
                setPasswordNotice(null)
                setPasswordOpen(true)
                setConfirmSignOut(false)
              }}
            />
          )}
          {passwordNotice ? <Text style={styles.note}>{passwordNotice}</Text> : null}

          {confirmSignOut ? (
            <>
              <Text style={styles.section}>{t('customer.profileLogOutTitle')}</Text>
              <Text style={styles.muted}>{t('customer.profileLogOutMessage')}</Text>
              <Button label={t('customer.profileLogOut')} variant="brand" onPress={() => void signOut()} />
              <Button label={t('customer.profileStay')} variant="secondary" onPress={() => setConfirmSignOut(false)} />
            </>
          ) : (
            <Button
              label={t('customer.profileLogOut')}
              variant="secondary"
              onPress={() => {
                setConfirmSignOut(true)
                closePassword()
              }}
            />
          )}
        </View>
      ) : null}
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
  section: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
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
  muted: {
    color: colors.textMuted,
    fontSize: 13,
  },
  note: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '600',
  },
})
