import { t } from '@/lib/i18n'
import { SymbolView } from 'expo-symbols'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View, type TextStyle } from 'react-native'

import { gccCountries, type GccDial } from '@/components/auth/auth-role'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Props = {
  value: string
  onChangeText: (value: string) => void
  dial: GccDial
  onDialChange: (dial: GccDial) => void
}

export function PhoneField({ value, onChangeText, dial, onDialChange }: Props) {
  const [open, setOpen] = useState(false)
  const [focused, setFocused] = useState(false)
  const selected = gccCountries.find((country) => country.dial === dial) ?? gccCountries[0]
  const selectedName = t(`countries.${selected.code}`)

  return (
    <View style={[styles.wrap, open ? styles.open : null]}>
      <View style={[styles.field, focused ? styles.focused : null]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${selectedName} +${selected.dial}`}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((current) => !current)}
          style={styles.code}
        >
          <Text style={styles.flag}>{selected.flag}</Text>
          <Text style={styles.dial}>+{selected.dial}</Text>
          <SymbolView
            name={{ ios: 'chevron.down', android: 'arrow_drop_down', web: 'arrow_drop_down' }}
            tintColor={colors.petrol}
            size={14}
          />
        </Pressable>
        <TextInput
          accessibilityLabel={t('auth.phone')}
          value={value}
          onChangeText={onChangeText}
          placeholder={t('auth.phone')}
          placeholderTextColor="#8AA0A6"
          keyboardType="phone-pad"
          autoCapitalize="none"
          autoCorrect={false}
          editable
          selectionColor={colors.petrol}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, noBrowserOutline]}
        />
      </View>
      {open ? (
        <View style={styles.menu}>
          {gccCountries.map((country) => {
            const active = country.dial === selected.dial
            return (
              <Pressable
                key={country.code}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  onDialChange(country.dial)
                  setOpen(false)
                }}
                style={[styles.option, active ? styles.optionActive : null]}
              >
                <Text style={styles.flag}>{country.flag}</Text>
                <Text style={styles.name}>{t(`countries.${country.code}`)}</Text>
                <Text style={styles.optionDial}>+{country.dial}</Text>
              </Pressable>
            )
          })}
        </View>
      ) : null}
    </View>
  )
}

const noBrowserOutline = {
  outlineStyle: 'none',
  outlineWidth: 0,
} as unknown as TextStyle

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
  open: {
    zIndex: 20,
  },
  field: {
    minHeight: 56,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#E3EAED',
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: spacing.sm,
    paddingEnd: spacing.sm,
  },
  focused: {
    borderColor: '#8FB8C0',
  },
  code: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingStart: spacing.sm,
    paddingEnd: spacing.sm,
    minHeight: 40,
    borderEndWidth: 1,
    borderEndColor: '#E3EAED',
  },
  flag: {
    fontSize: 18,
  },
  dial: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
  input: {
    flex: 1,
    color: colors.petrol,
    fontSize: 16,
    paddingVertical: spacing.md,
    paddingStart: spacing.sm,
  },
  menu: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E3EAED',
    paddingVertical: spacing.xs,
    shadowColor: colors.petrol,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  optionActive: {
    backgroundColor: colors.ice,
  },
  name: {
    flex: 1,
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '600',
  },
  optionDial: {
    color: '#5E7A80',
    fontSize: 14,
    fontWeight: '700',
  },
})
