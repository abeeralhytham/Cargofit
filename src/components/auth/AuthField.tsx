import { SymbolView } from 'expo-symbols'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View, type TextStyle } from 'react-native'

import { en } from '@/lib/i18n/en'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Props = {
  label: string
  value: string
  onChangeText: (value: string) => void
  secure?: boolean
  keyboardType?: 'default' | 'email-address' | 'phone-pad'
  autoCapitalize?: 'none' | 'words'
  editable?: boolean
  prefix?: string
}

export function AuthField({
  label,
  value,
  onChangeText,
  secure = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  editable = true,
  prefix,
}: Props) {
  const [hidden, setHidden] = useState(true)
  const [focused, setFocused] = useState(false)

  return (
    <View style={[styles.field, focused ? styles.focused : null, editable ? null : styles.locked]}>
      {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={label}
        placeholderTextColor="#8AA0A6"
        secureTextEntry={secure && hidden}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        editable={editable}
        selectionColor={colors.petrol}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, noBrowserOutline]}
      />
      {secure ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hidden ? en.auth.showPassword : en.auth.hidePassword}
          onPress={() => setHidden((current) => !current)}
          hitSlop={8}
          style={styles.eye}
        >
          <SymbolView
            name={
              hidden
                ? { ios: 'eye', android: 'visibility', web: 'visibility' }
                : { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' }
            }
            tintColor={colors.petrol}
            size={18}
          />
        </Pressable>
      ) : null}
    </View>
  )
}

const noBrowserOutline = {
  outlineStyle: 'none',
  outlineWidth: 0,
} as unknown as TextStyle

const styles = StyleSheet.create({
  field: {
    minHeight: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#E3EAED',
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: spacing.md,
    paddingEnd: spacing.sm,
  },
  focused: {
    borderColor: '#8FB8C0',
  },
  locked: {
    opacity: 0.55,
  },
  prefix: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
    marginEnd: spacing.sm,
  },
  input: {
    flex: 1,
    color: colors.petrol,
    fontSize: 16,
    paddingVertical: spacing.md,
  },
  eye: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
