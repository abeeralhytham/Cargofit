import { Pressable, StyleSheet, Text } from 'react-native'

import { colors } from '@/theme/colors'
import { radius, spacing } from '@/theme/spacing'
import { fontSize } from '@/theme/typography'

type Variant = 'primary' | 'secondary' | 'brand'

type Props = {
  label: string
  onPress: () => void
  disabled?: boolean
  variant?: Variant
}

export function Button({ label, onPress, disabled = false, variant = 'primary' }: Props) {
  const brand = variant === 'brand'
  const primary = variant === 'primary'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        brand ? styles.brand : null,
        primary ? styles.primary : null,
        !brand && !primary ? styles.secondary : null,
        pressed && !disabled ? styles.pressed : null,
        disabled ? styles.disabled : null,
      ]}
    >
      <Text
        style={[
          styles.label,
          brand ? styles.brandLabel : null,
          primary ? styles.primaryLabel : null,
          !brand && !primary ? styles.secondaryLabel : null,
        ]}
      >
        {label}
      </Text>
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
  brand: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: colors.petrol,
    justifyContent: 'center',
  },
  brandLabel: {
    color: colors.lime,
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
