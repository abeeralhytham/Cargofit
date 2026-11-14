import { SymbolView } from 'expo-symbols'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { type AppLocale } from '@/lib/i18n'
import { useAppLocale } from '@/providers/locale-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

const OPTIONS: { locale: AppLocale; labelKey: 'profile.languageEnglish' | 'profile.languageArabic' }[] = [
  { locale: 'en', labelKey: 'profile.languageEnglish' },
  { locale: 'ar', labelKey: 'profile.languageArabic' },
]

type Props = {
  /** Close sibling settings panels when language opens. */
  onOpen?: () => void
}

/** Compact language picker for Profile → Settings. */
export function LanguageSettings({ onOpen }: Props) {
  const { locale, setLocale, t } = useAppLocale()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const currentLabel =
    locale === 'ar' ? t('profile.languageArabic') : t('profile.languageEnglish')

  async function choose(next: AppLocale) {
    if (next === locale || saving) {
      setOpen(false)
      return
    }
    setSaving(true)
    try {
      await setLocale(next)
      setOpen(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled: saving }}
        disabled={saving}
        onPress={() => {
          const nextOpen = !open
          setOpen(nextOpen)
          if (nextOpen) {
            onOpen?.()
          }
        }}
        style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
      >
        <View style={styles.copy}>
          <Text style={styles.label}>{t('profile.language')}</Text>
          <Text style={styles.value}>{currentLabel}</Text>
        </View>
        <SymbolView
          name={
            open
              ? { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' }
              : { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }
          }
          tintColor={colors.petrol}
          size={20}
        />
      </Pressable>

      {open ? (
        <View style={styles.menu}>
          <Text style={styles.hint}>{t('profile.languageHint')}</Text>
          {OPTIONS.map((option) => {
            const selected = option.locale === locale
            return (
              <Pressable
                key={option.locale}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: saving }}
                disabled={saving}
                onPress={() => void choose(option.locale)}
                style={({ pressed }) => [
                  styles.option,
                  selected ? styles.optionSelected : null,
                  pressed && !saving ? styles.pressed : null,
                ]}
              >
                <Text style={[styles.optionLabel, selected ? styles.optionLabelSelected : null]}>
                  {t(option.labelKey)}
                </Text>
                {selected ? (
                  <SymbolView
                    name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                    tintColor={colors.petrol}
                    size={18}
                  />
                ) : null}
              </Pressable>
            )
          })}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
  },
  row: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.ice,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  label: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'left',
    writingDirection: 'auto',
  },
  value: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'left',
    writingDirection: 'auto',
  },
  menu: {
    gap: spacing.xs,
  },
  hint: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'left',
    writingDirection: 'auto',
  },
  option: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D5E6EA',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  optionSelected: {
    backgroundColor: colors.ice,
    borderColor: colors.lime,
  },
  optionLabel: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'left',
    writingDirection: 'auto',
  },
  optionLabelSelected: {
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.88,
  },
})
