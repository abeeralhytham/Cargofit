import { StyleSheet, Text, TextInput, View } from 'react-native'

import { colors } from '@/theme/colors'
import { radius, spacing } from '@/theme/spacing'
import { fontSize } from '@/theme/typography'

type Props = {
  label: string
  value: string
  onChangeText: (value: string) => void
  secureTextEntry?: boolean
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'number-pad' | 'decimal-pad' | 'numeric'
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
  editable?: boolean
  appearance?: 'default' | 'brand'
}

export function TextField({
  label,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  editable = true,
  appearance = 'default',
}: Props) {
  const brand = appearance === 'brand'
  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, brand ? styles.brandLabel : null]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        editable={editable}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, brand ? styles.brandInput : null, editable ? null : styles.locked]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  label: {
    fontSize: fontSize.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius,
    paddingStart: spacing.md,
    paddingEnd: spacing.md,
    paddingVertical: spacing.sm + spacing.xs,
    fontSize: fontSize.body,
    color: colors.text,
  },
  locked: {
    opacity: 0.6,
  },
  brandLabel: {
    color: colors.petrol,
  },
  brandInput: {
    borderColor: 'transparent',
    backgroundColor: colors.ice,
    borderRadius: 16,
    color: colors.petrol,
  },
})
