import { router, type Href } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { t } from '@/lib/i18n'
import { useAppLocale } from '@/providers/locale-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Props = {
  onPress: () => void
  label?: string
}

/** Prefer history back; otherwise land on a safe screen for this flow. */
export function navigateBack(fallback: Href) {
  if (router.canGoBack()) {
    router.back()
    return
  }
  router.replace(fallback)
}

/** Stack header options: shared boxed arrow, never the system chevron. */
export function stackBackOptions(fallback: Href) {
  return {
    headerBackVisible: false,
    headerLeft: () => <BackButton onPress={() => navigateBack(fallback)} />,
    headerLeftContainerStyle: styles.headerSide,
  }
}

/** Shared back control. The box is the arrow; the label is optional. */
export function BackButton({ onPress, label }: Props) {
  const { isRTL } = useAppLocale()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? t('common.back')}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      <View style={styles.box}>
        <SymbolView
          name={
            isRTL
              ? { ios: 'chevron.right', android: 'arrow_forward', web: 'arrow_forward' }
              : { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }
          }
          tintColor={colors.petrol}
          size={16}
        />
      </View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  headerSide: {
    paddingStart: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
    minHeight: 40,
  },
  box: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    // Surface (white) so the control stays visible on ice headers and light screens.
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#D5E6EA',
  },
  label: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'left',
    writingDirection: 'auto',
  },
  pressed: {
    opacity: 0.82,
  },
})
