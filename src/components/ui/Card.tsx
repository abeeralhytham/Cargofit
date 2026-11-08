import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { colors } from '@/theme/colors'
import { radius, spacing } from '@/theme/spacing'

export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    padding: spacing.md,
    gap: spacing.sm,
  },
})
