import { StyleSheet, Text, View } from 'react-native'

import { en } from '@/lib/i18n/en'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { fontSize } from '@/theme/typography'

export function PreviewBanner() {
  return (
    <View style={styles.banner}>
      <Text style={styles.label}>{en.preview.banner}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.banner,
    paddingVertical: spacing.sm,
    paddingStart: spacing.md,
    paddingEnd: spacing.md,
  },
  label: {
    color: colors.bannerText,
    fontSize: fontSize.caption,
    fontWeight: '600',
    textAlign: 'center',
  },
})
