import { SymbolView } from 'expo-symbols'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Option = {
  key: string
  label: string
}

type Props = {
  label: string
  value: string
  placeholder: string
  open: boolean
  onToggle: () => void
  options: Option[]
  onSelect: (key: string) => void
  disabled?: boolean
}

export function SelectField({
  label,
  value,
  placeholder,
  open,
  onToggle,
  options,
  onSelect,
  disabled = false,
}: Props) {
  return (
    <View style={styles.selectWrap}>
      <Text style={styles.selectLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onToggle}
        style={[styles.selectButton, disabled ? styles.disabled : null]}
      >
        <Text style={value ? styles.selectValue : styles.selectPlaceholder}>{value || placeholder}</Text>
        <SymbolView
          name={{ ios: 'chevron.down', android: 'arrow_drop_down', web: 'arrow_drop_down' }}
          tintColor={colors.petrol}
          size={18}
        />
      </Pressable>
      {open && !disabled ? (
        <ScrollView
          style={styles.menu}
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
        >
          {options.map((option) => (
            <Pressable
              key={option.key}
              accessibilityRole="button"
              onPress={() => onSelect(option.key)}
              style={({ pressed }) => [styles.menuItem, pressed ? styles.pressed : null]}
            >
              <Text style={styles.menuLabel}>{option.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  selectWrap: {
    gap: spacing.xs,
    zIndex: 2,
  },
  selectLabel: {
    color: colors.petrol,
    fontSize: 13,
    fontWeight: '600',
  },
  selectButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.ice,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  selectValue: {
    color: colors.petrol,
    fontSize: 16,
    flex: 1,
  },
  selectPlaceholder: {
    color: colors.textMuted,
    fontSize: 16,
    flex: 1,
  },
  menu: {
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#D5E6EA',
    overflow: 'hidden',
    maxHeight: 220,
  },
  menuItem: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  menuLabel: {
    color: colors.petrol,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.6,
  },
})
