import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useCallback, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { EmptyState } from '@/components/ui/EmptyState'
import { formatDimensions, formatWeight } from '@/lib/format'
import { listPreviewVehicles, type PreviewVehicle } from '@/lib/preview-vehicles'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

export function CarrierVehicles() {
  const [rows, setRows] = useState<PreviewVehicle[]>([])

  useFocusEffect(
    useCallback(() => {
      setRows(listPreviewVehicles())
    }, []),
  )

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {rows.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState title={t('carrier.vehiclesEmptyTitle')} message={t('carrier.vehiclesEmptyMessage')} />
          </View>
        ) : (
          rows.map((vehicle) => (
            <View key={vehicle.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.mark}>
                  <SymbolView
                    name={{ ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' }}
                    tintColor={colors.petrol}
                    size={18}
                  />
                </View>
                <View style={styles.copy}>
                  <Text style={styles.title}>{vehicle.vehicleType}</Text>
                  <Text style={styles.meta}>{vehicle.plateNumber}</Text>
                </View>
              </View>
              <Text style={styles.meta}>
                {t('carrier.cargoLabel')}:{' '}
                {formatDimensions(vehicle.cargoLengthCm, vehicle.cargoWidthCm, vehicle.cargoHeightCm)}
              </Text>
              <Text style={styles.meta}>
                {t('carrier.payloadLabel')}: {formatWeight(vehicle.maxPayloadKg)}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('carrier.addVehicle')}
        onPress={() => router.push('/(carrier)/add-vehicle')}
        style={({ pressed }) => [styles.addButton, pressed ? styles.pressed : null]}
      >
        <Text style={styles.addLabel}>{t('carrier.addVehicle')}</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: spacing.md,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    color: '#5E7A80',
    fontSize: 13,
  },
  addButton: {
    minHeight: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  addLabel: {
    color: colors.ice,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.88,
  },
})
