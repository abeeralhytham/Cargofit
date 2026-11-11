import { StyleSheet, Text, View } from 'react-native'

import { colors } from '@/theme/colors'

/** Soft shapes behind the auth screens. Touches pass through. */
export function AuthBackdrop({ watermark = true }: { watermark?: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.ice} />
      <View style={styles.lime} />
      <View style={styles.petrol} />
      {watermark ? <Text style={styles.watermark}>CARGOFIT</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  ice: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: colors.ice,
  },
  lime: {
    position: 'absolute',
    top: 36,
    right: -30,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.lime,
    opacity: 0.45,
  },
  petrol: {
    position: 'absolute',
    bottom: -90,
    left: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: colors.petrol,
    opacity: 0.05,
  },
  watermark: {
    position: 'absolute',
    top: 12,
    left: -8,
    right: -8,
    color: '#F2F5F6',
    fontSize: 56,
    fontWeight: '800',
    letterSpacing: 2,
    textAlign: 'center',
  },
})
