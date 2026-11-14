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
    textAlign: 'left',
    writingDirection: 'auto',
  },
  heading: {
    fontSize: fontSize.heading,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'left',
    writingDirection: 'auto',
  },
  body: {
    fontSize: fontSize.body,
    color: colors.text,
    textAlign: 'left',
    writingDirection: 'auto',
  },
  muted: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'left',
    writingDirection: 'auto',
  },
  caption: {
    fontSize: fontSize.caption,
    color: colors.textMuted,
    textAlign: 'left',
    writingDirection: 'auto',
  },
  error: {
    fontSize: fontSize.caption,
    color: colors.danger,
    textAlign: 'left',
    writingDirection: 'auto',
  },
  info: {
    fontSize: fontSize.body,
    color: colors.accent,
    textAlign: 'left',
    writingDirection: 'auto',
  },
})
