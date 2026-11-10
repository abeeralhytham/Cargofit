import { useEffect, useState, type ReactNode } from 'react'
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native'

const COLUMN_WIDTH = 390
const DESKTOP_MIN_WIDTH = 768

type Props = {
  children: ReactNode
}

/**
 * On a desktop browser the app stays a mobile column and fills the viewport height.
 * Native builds, and phone browsers, keep the full screen.
 */
export function WebPhoneFrame({ children }: Props) {
  const { width, height } = useWindowDimensions()
  const [finePointer, setFinePointer] = useState(false)

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      return
    }
    const media = window.matchMedia('(pointer: fine)')
    const apply = () => setFinePointer(media.matches)
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [])

  const narrowColumn = finePointer && width >= DESKTOP_MIN_WIDTH
  if (!narrowColumn) {
    return <View style={styles.fill}>{children}</View>
  }

  return (
    <View style={[styles.stage, { height }]}>
      <View style={[styles.column, { height }]}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  stage: {
    width: '100%',
    alignItems: 'center',
  },
  column: {
    width: COLUMN_WIDTH,
    overflow: 'hidden',
  },
})
