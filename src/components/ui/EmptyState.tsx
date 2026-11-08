import { StyleSheet, Text, View } from 'react-native'

import { spacing } from '@/theme/spacing'
import { text } from '@/theme/typography'

type Props = {
  title: string
  message?: string
}

export function EmptyState({ title, message }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={[text.heading, styles.center]}>{title}</Text>
      {message ? <Text style={[text.muted, styles.center]}>{message}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  center: {
    textAlign: 'center',
  },
})
