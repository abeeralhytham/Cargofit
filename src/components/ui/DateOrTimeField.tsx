import { t } from '@/lib/i18n'
import { DateTimePicker } from '@expo/ui/community/datetime-picker'
import { SymbolView } from 'expo-symbols'
import { createElement, useId } from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'

import { formatPickedDate, formatPickedTime } from '@/lib/carrier-trip-schedule'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Props = {
  label: string
  mode: 'date' | 'time'
  value: string
  displayValue: string
  placeholder: string
  open: boolean
  onOpen: () => void
  onClose: () => void
  onChange: (value: string) => void
  companionDate: string
  companionTime: string
  disabled?: boolean
  minimumDate?: Date
}

function parsePartToDate(date: string, time: string, mode: 'date' | 'time'): Date {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '2026-01-01'
  const safeTime = /^\d{2}:\d{2}$/.test(time) ? time : mode === 'time' ? '09:00' : '12:00'
  const parsed = new Date(`${safeDate}T${safeTime}:00+03:00`)
  if (Number.isNaN(parsed.getTime())) {
    return new Date()
  }
  return parsed
}

export function DateOrTimeField({
  label,
  mode,
  value,
  displayValue,
  placeholder,
  open,
  onOpen,
  onClose,
  onChange,
  companionDate,
  companionTime,
  disabled = false,
  minimumDate,
}: Props) {
  const inputId = useId()
  const parsed = parsePartToDate(companionDate, companionTime, mode)
  const selected =
    mode === 'date' && minimumDate && parsed.getTime() < minimumDate.getTime() ? minimumDate : parsed
  const earliest = mode === 'date' && minimumDate ? formatPickedDate(minimumDate) : ''
  const icon =
    mode === 'date'
      ? ({ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' } as const)
      : ({ ios: 'clock', android: 'schedule', web: 'schedule' } as const)

  function openWebPicker() {
    if (typeof document === 'undefined') {
      return
    }
    const node = document.getElementById(inputId) as HTMLInputElement | null
    if (!node) {
      return
    }
    if (typeof node.showPicker === 'function') {
      try {
        node.showPicker()
        return
      } catch {
        // Fall through to click().
      }
    }
    node.click()
  }

  function applyChange(next: string) {
    if (earliest !== '' && next !== '' && next < earliest) {
      return
    }
    onChange(next)
  }

  return (
    <View style={styles.selectWrap}>
      <Text style={styles.selectLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          if (disabled) {
            return
          }
          if (Platform.OS === 'web') {
            openWebPicker()
            return
          }
          onOpen()
        }}
        style={[styles.selectButton, disabled ? styles.disabled : null]}
      >
        <Text style={displayValue ? styles.selectValue : styles.selectPlaceholder}>
          {displayValue || placeholder}
        </Text>
        <SymbolView name={icon} tintColor={colors.petrol} size={18} />
      </Pressable>

      {Platform.OS === 'web'
        ? createElement('input', {
            id: inputId,
            type: mode,
            value: value || '',
            min: earliest !== '' ? earliest : undefined,
            onChange: (event: { target: { value: string } }) => {
              applyChange(event.target.value)
            },
            style: {
              position: 'absolute',
              opacity: 0,
              pointerEvents: 'none',
              width: 1,
              height: 1,
              border: 0,
              padding: 0,
              margin: 0,
            },
            'aria-hidden': true,
            tabIndex: -1,
          })
        : null}

      {Platform.OS !== 'web' && open && !disabled ? (
        <View style={styles.pickerPanel}>
          <DateTimePicker
            value={selected}
            mode={mode}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            presentation={Platform.OS === 'android' ? 'dialog' : 'inline'}
            is24Hour
            accentColor={colors.petrol}
            themeVariant="light"
            locale="en_GB"
            timeZoneName="Asia/Riyadh"
            {...(mode === 'date' && minimumDate ? { minimumDate } : null)}
            onValueChange={(_event, date) => {
              if (!date) {
                return
              }
              applyChange(mode === 'date' ? formatPickedDate(date) : formatPickedTime(date))
              if (Platform.OS === 'android') {
                onClose()
              }
            }}
            onDismiss={onClose}
          />
          {Platform.OS === 'ios' ? (
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.pickerDone, pressed ? styles.pressed : null]}
            >
              <Text style={styles.pickerDoneLabel}>{t('common.done')}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  selectWrap: {
    gap: spacing.xs,
    zIndex: 2,
  },
  selectLabel: {
    color: colors.petrol,
    fontSize: 13,
    fontWeight: '600',
  },
  selectButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.ice,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  selectValue: {
    color: colors.petrol,
    fontSize: 16,
    flex: 1,
  },
  selectPlaceholder: {
    color: colors.textMuted,
    fontSize: 16,
    flex: 1,
  },
  pickerPanel: {
    borderRadius: 16,
    backgroundColor: colors.ice,
    borderWidth: 1,
    borderColor: '#D5E6EA',
    padding: spacing.sm,
    gap: spacing.sm,
    overflow: 'hidden',
  },
  pickerDone: {
    alignSelf: 'flex-end',
    minHeight: 36,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  pickerDoneLabel: {
    color: colors.ice,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.6,
  },
})
