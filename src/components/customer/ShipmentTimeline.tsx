import { t } from '@/lib/i18n'
import { formatDateTime } from '@/lib/format'
import {
  buildShipmentTimeline,
  showCarrierDetails,
  showTransportDocument,
  type ShipmentCarrier,
  type StatusEvent,
  type TimelineStep,
} from '@/lib/queries/status'
import type { RequestStatus } from '@/lib/queries/requests'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { SymbolView } from 'expo-symbols'
import { StyleSheet, Text, View } from 'react-native'

type Props = {
  status: RequestStatus
  createdAt: string | null
  events: StatusEvent[]
  carrier: ShipmentCarrier | null
  transportDocument: string | null
}

function stepIcon(step: TimelineStep) {
  if (step.state === 'done') {
    return { ios: 'checkmark', android: 'check', web: 'check' } as const
  }
  if (step.key === 'cancelled' || step.state === 'cancelled') {
    return { ios: 'xmark', android: 'close', web: 'close' } as const
  }
  if (step.key === 'created') {
    return { ios: 'doc.text.fill', android: 'description', web: 'description' } as const
  }
  if (step.key === 'offered') {
    return { ios: 'tag.fill', android: 'sell', web: 'sell' } as const
  }
  if (step.key === 'confirmed') {
    return { ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' } as const
  }
  if (step.key === 'picked_up') {
    return { ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' } as const
  }
  if (step.key === 'in_transit') {
    return { ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' } as const
  }
  return { ios: 'flag.fill', android: 'flag', web: 'flag' } as const
}

function nodeColors(step: TimelineStep) {
  if (step.state === 'done') {
    return { fill: colors.petrol, icon: colors.lime, line: colors.petrol }
  }
  if (step.state === 'current') {
    return { fill: colors.lime, icon: colors.petrol, line: '#D5E4E7' }
  }
  if (step.state === 'cancelled') {
    return { fill: colors.danger, icon: '#FFFFFF', line: colors.danger }
  }
  return { fill: '#EEF2F4', icon: colors.neutral, line: '#D5E4E7' }
}

export function ShipmentTimeline({ status, createdAt, events, carrier, transportDocument }: Props) {
  const steps = buildShipmentTimeline(status, createdAt, events)
  const carrierVisible = showCarrierDetails(status) && carrier !== null
  const documentVisible = showTransportDocument(status)

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t('customer.timelineTitle')}</Text>

      <View style={styles.list}>
        {steps.map((step, index) => {
          const palette = nodeColors(step)
          const last = index === steps.length - 1
          return (
            <View key={step.key} style={styles.row}>
              <View style={styles.rail}>
                <View style={[styles.node, { backgroundColor: palette.fill }]}>
                  <SymbolView name={stepIcon(step)} tintColor={palette.icon} size={14} />
                </View>
                {last ? null : <View style={[styles.connector, { backgroundColor: palette.line }]} />}
              </View>
              <View style={[styles.copy, last ? null : styles.copyGap]}>
                <Text
                  style={[
                    styles.label,
                    step.state === 'upcoming' ? styles.labelMuted : null,
                    step.state === 'current' ? styles.labelCurrent : null,
                    step.state === 'cancelled' ? styles.labelCancelled : null,
                  ]}
                >
                  {step.label}
                </Text>
                {step.at ? <Text style={styles.time}>{formatDateTime(step.at)}</Text> : null}
              </View>
            </View>
          )
        })}
      </View>

      {carrierVisible && carrier ? (
        <View style={styles.metaBlock}>
          <Text style={styles.metaTitle}>{t('customer.carrierLabel')}</Text>
          <Text style={styles.metaValue}>{carrier.name}</Text>
          {carrier.phone ? (
            <Text style={styles.metaMuted}>
              {t('customer.carrierPhone')}: {carrier.phone}
            </Text>
          ) : null}
          {carrier.vehicleType ? (
            <Text style={styles.metaMuted}>
              {t('customer.vehicleTypeLabel')}: {carrier.vehicleType}
            </Text>
          ) : null}
        </View>
      ) : null}

      {documentVisible ? (
        <View style={styles.metaBlock}>
          <Text style={styles.metaTitle}>{t('customer.transportDocument')}</Text>
          <Text style={transportDocument ? styles.metaValue : styles.metaMuted}>
            {transportDocument ?? t('customer.transportDocumentMissing')}
          </Text>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.md,
  },
  title: {
    color: colors.petrol,
    fontSize: 17,
    fontWeight: '700',
  },
  list: {
    gap: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.sm,
  },
  rail: {
    width: 28,
    alignItems: 'center',
  },
  node: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connector: {
    width: 2,
    flex: 1,
    minHeight: 18,
    marginVertical: 2,
  },
  copy: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: spacing.sm,
    gap: 2,
  },
  copyGap: {
    minHeight: 48,
  },
  label: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
  labelCurrent: {
    color: colors.petrol,
  },
  labelMuted: {
    color: colors.neutral,
    fontWeight: '600',
  },
  labelCancelled: {
    color: colors.danger,
  },
  time: {
    color: '#5E7A80',
    fontSize: 12,
  },
  metaBlock: {
    borderTopWidth: 1,
    borderTopColor: '#E7EEF0',
    paddingTop: spacing.sm,
    gap: 2,
  },
  metaTitle: {
    color: '#5E7A80',
    fontSize: 12,
    fontWeight: '600',
  },
  metaValue: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
  metaMuted: {
    color: '#5E7A80',
    fontSize: 13,
  },
})
