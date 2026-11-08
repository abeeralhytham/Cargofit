import { Pressable, StyleSheet, Text } from 'react-native'

import { colors } from '@/theme/colors'
import { radius, spacing } from '@/theme/spacing'
import { fontSize } from '@/theme/typography'

type Variant = 'primary' | 'secondary'

type Props = {
  label: string
  onPress: () => void
  disabled?: boolean
  variant?: Variant
}

export function Button({ label, onPress, disabled = false, variant = 'primary' }: Props) {
  const primary = variant === 'primary'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.secondary,
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
      ]}
    >
      <Text style={[styles.label, primary ? styles.primaryLabel : styles.secondaryLabel]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    width: '100%',
    borderRadius: radius,
    paddingVertical: spacing.sm + spacing.xs,
    paddingStart: spacing.md,
    paddingEnd: spacing.md,
    alignItems: 'center',
  },
  primary: {
    backgroundColor: colors.accent,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  primaryLabel: {
    color: colors.accentText,
  },
  secondaryLabel: {
    color: colors.text,
  },
  label: {
    fontSize: fontSize.body,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.45,
  },
})
