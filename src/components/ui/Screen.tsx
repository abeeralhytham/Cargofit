import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { SafeAreaView, type Edge } from 'react-native-safe-area-context'

import { PreviewBanner } from '@/components/shared/PreviewBanner'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Props = {
  children: ReactNode
  edges?: readonly Edge[]
}

export function Screen({ children, edges = ['top'] }: Props) {
  const { isPreview } = useAuth()
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {isPreview ? <PreviewBanner /> : null}
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  body: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
})
