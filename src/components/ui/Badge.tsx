import { StyleSheet, Text, View } from 'react-native'

import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { fontSize } from '@/theme/typography'

type Props = {
  label: string
  color: string
}

export function Badge({ label, color }: Props) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.label}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingVertical: spacing.xs,
    paddingStart: spacing.sm,
    paddingEnd: spacing.sm,
  },
  label: {
    color: colors.accentText,
    fontSize: fontSize.caption,
    fontWeight: '600',
  },
})
