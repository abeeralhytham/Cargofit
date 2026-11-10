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
  backgroundColor?: string
  bottomInset?: number
}

export function Screen({
  children,
  edges = ['top'],
  backgroundColor = colors.background,
  bottomInset = 0,
}: Props) {
  const { isPreview } = useAuth()
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor }]} edges={edges}>
      {isPreview ? <PreviewBanner /> : null}
      <View style={[styles.body, { paddingBottom: spacing.md + bottomInset }]}>{children}</View>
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
