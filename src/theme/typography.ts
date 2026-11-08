import { StyleSheet } from 'react-native'

import { colors } from '@/theme/colors'

export const fontSize = {
  title: 28,
  heading: 20,
  body: 16,
  caption: 13,
}

export const text = StyleSheet.create({
  title: {
    fontSize: fontSize.title,
    fontWeight: '700',
    color: colors.text,
  },
  heading: {
    fontSize: fontSize.heading,
    fontWeight: '600',
    color: colors.text,
  },
  body: {
    fontSize: fontSize.body,
    color: colors.text,
  },
  muted: {
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  caption: {
    fontSize: fontSize.caption,
    color: colors.textMuted,
  },
  error: {
    fontSize: fontSize.caption,
    color: colors.danger,
  },
  info: {
    fontSize: fontSize.body,
    color: colors.accent,
  },
})
