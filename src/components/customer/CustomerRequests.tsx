import { requestErrorText, t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SymbolView } from 'expo-symbols'

import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { requestStatus, statusMeta } from '@/lib/constants'
import { formatDate, formatShipmentRef } from '@/lib/format'
import { getPreviewCustomerRequests } from '@/lib/preview-requests'
import {
  listCustomerRequests,
  type CustomerRequestSummary,
  type RequestStatus,
} from '@/lib/queries/requests'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'
import { text } from '@/theme/typography'

type StatusFilter = 'all' | RequestStatus
type LoadMode = 'initial' | 'pull' | 'focus'

type SymbolName = {
  ios: 'shippingbox.fill' | 'mappin' | 'flag.fill' | 'calendar' | 'tag.fill' | 'chevron.forward'
  android: 'inventory_2' | 'location_on' | 'flag' | 'calendar_month' | 'sell' | 'chevron_right'
  web: 'inventory_2' | 'location_on' | 'flag' | 'calendar_month' | 'sell' | 'chevron_right'
}

const FILTERS: StatusFilter[] = ['all', ...(Object.keys(requestStatus) as RequestStatus[])]

const FIELD_ICONS = {
  pickup: { ios: 'mappin', android: 'location_on', web: 'location_on' },
  destination: { ios: 'flag.fill', android: 'flag', web: 'flag' },
  date: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  offers: { ios: 'tag.fill', android: 'sell', web: 'sell' },
} as const satisfies Record<string, SymbolName>

function offersText(count: number) {
  const unit = count === 1 ? t('customer.offerOne') : t('customer.offers')
  return `${count} ${unit}`
}

function displayValue(value: string) {
  const trimmed = value.trim()
  return trimmed === '' ? t('common.emptyValue') : trimmed
}

function openRequest(id: string) {
  router.push({
    pathname: '/customer/requests/[id]',
    params: { id },
  })
}

function openNewRequest() {
  router.push('/customer/new-request')
}

export function CustomerRequests() {
  const { isPreview, profile } = useAuth()
  const customerId = profile?.id
  const [requests, setRequests] = useState<CustomerRequestSummary[] | null>(null)
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const seq = useRef(0)
  const nextMode = useRef<LoadMode>('initial')

  const load = useCallback(
    async (mode: LoadMode) => {
      const ticket = ++seq.current
      if (mode === 'pull') {
        setRefreshing(true)
      } else if (mode === 'initial') {
        setLoading(true)
      }

      try {
        const rows =
          isPreview || customerId === 'preview'
            ? getPreviewCustomerRequests()
            : await listCustomerRequests(customerId ?? '')
        if (ticket !== seq.current) {
          return
        }
        setRequests(rows)
        setError(null)
      } catch (err) {
        if (ticket !== seq.current) {
          return
        }
        console.error(err)
        const message =
          err instanceof Error && err.message.trim() !== ''
            ? requestErrorText(err.message)
            : t('customer.requestsErrorMessage')
        setError(message)
      } finally {
        if (ticket === seq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [customerId, isPreview],
  )

  useFocusEffect(
    useCallback(() => {
      const mode = nextMode.current
      nextMode.current = 'focus'
      void load(mode)
    }, [load]),
  )

  const filtered = (requests ?? []).filter((request) => filter === 'all' || request.status === filter)
  const showList = requests !== null

  return (
    <View style={styles.root}>
      <FilterBar value={filter} onChange={setFilter} disabled={!showList && loading} />
      {loading && !showList ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.petrol} />
          <Text style={styles.loadingLabel}>{t('customer.loadingRequests')}</Text>
        </View>
      ) : error && !showList ? (
        <View style={styles.center}>
          <EmptyState title={t('customer.requestsErrorTitle')} message={error} />
          <ActionButton label={t('customer.retry')} onPress={() => void load('initial')} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <RequestCard request={item} />}
          ItemSeparatorComponent={Separator}
          style={styles.list}
          contentContainerStyle={[styles.listContent, filtered.length === 0 ? styles.listEmpty : null]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load('pull')}
              tintColor={colors.petrol}
              colors={[colors.petrol]}
            />
          }
          ListHeaderComponent={
            error ? (
              <View style={styles.inlineError}>
                <Text style={text.error}>{error}</Text>
                <Pressable accessibilityRole="button" onPress={() => void load('initial')}>
                  <Text style={styles.inlineRetry}>{t('customer.retry')}</Text>
                </Pressable>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            requests !== null && requests.length === 0 ? (
              <View style={styles.center}>
                <EmptyState title={t('customer.emptyTitle')} message={t('customer.emptyMessage')} />
                <ActionButton label={t('customer.createRequest')} onPress={openNewRequest} />
              </View>
            ) : (
              <View style={styles.center}>
                <EmptyState title={t('customer.filteredEmptyTitle')} message={t('customer.filteredEmptyMessage')} />
                <ActionButton label={t('customer.showAllRequests')} onPress={() => setFilter('all')} />
              </View>
            )
          }
        />
      )}
    </View>
  )
}

function FilterBar({
  value,
  onChange,
  disabled,
}: {
  value: StatusFilter
  onChange: (next: StatusFilter) => void
  disabled: boolean
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.filterScroll}
      contentContainerStyle={styles.filters}
    >
      {FILTERS.map((item) => {
        const selected = item === value
        const dot = item === 'all' ? colors.lime : statusMeta('request', item).color
        return (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(item)}
            style={[styles.chip, selected ? styles.chipSelected : null]}
          >
            <View style={[styles.dot, { backgroundColor: dot }]} />
            <Text style={[styles.chipLabel, selected ? styles.chipLabelSelected : null]}>
              {item === 'all' ? t('customer.filterAll') : statusMeta('request', item).label}
            </Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

function RequestCard({ request }: { request: CustomerRequestSummary }) {
  const status = statusMeta('request', request.status).label
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatShipmentRef(request.refNo) || t('common.emptyValue')}, ${t('customer.pickupLabel')} ${request.pickupCity}, ${t('customer.destinationLabel')} ${request.destinationCity}, ${status}`}
      onPress={() => openRequest(request.id)}
      style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}
    >
      <View style={styles.cardTop}>
        <View style={styles.mark}>
          <SymbolView
            name={{ ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' }}
            tintColor={colors.petrol}
            size={18}
          />
        </View>
        <View style={styles.fieldCopy}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {formatShipmentRef(request.refNo) || t('common.emptyValue')}
          </Text>
          <Text style={styles.fieldValue} numberOfLines={1}>
            {displayValue(request.pickupCity)} {t('customer.routeArrow')} {displayValue(request.destinationCity)}
          </Text>
        </View>
        <SymbolView
          name={{ ios: 'chevron.forward', android: 'chevron_right', web: 'chevron_right' }}
          tintColor={colors.textMuted}
          size={14}
        />
      </View>
      <StatusBadge kind="request" value={request.status} />
      <Field icon={FIELD_ICONS.pickup} label={t('customer.pickupLabel')} value={displayValue(request.pickupCity)} />
      <Field
        icon={FIELD_ICONS.destination}
        label={t('customer.destinationLabel')}
        value={displayValue(request.destinationCity)}
      />
      <Field
        icon={FIELD_ICONS.date}
        label={t('customer.preferredPickupLabel')}
        value={displayValue(formatDate(request.preferredPickupDate))}
      />
      <Field icon={FIELD_ICONS.offers} label={t('customer.offersLabel')} value={offersText(request.offersCount)} />
    </Pressable>
  )
}

function Field({ icon, label, value }: { icon: SymbolName; label: string; value: string }) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldIcon}>
        <SymbolView name={icon} tintColor={colors.petrol} size={14} />
      </View>
      <View style={styles.fieldCopy}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={styles.fieldValue}>{value}</Text>
      </View>
    </View>
  )
}

function ActionButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed ? styles.pressed : null]}
    >
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  )
}

function Separator() {
  return <View style={styles.separator} />
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: spacing.md,
  },
  filterScroll: {
    flexGrow: 0,
    maxHeight: 44,
  },
  filters: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 36,
    borderRadius: 999,
    backgroundColor: colors.surface,
    paddingVertical: spacing.xs,
    paddingStart: spacing.sm,
    paddingEnd: spacing.sm + spacing.xs,
  },
  chipSelected: {
    backgroundColor: colors.petrol,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipLabel: {
    color: colors.petrol,
    fontSize: 13,
    fontWeight: '700',
  },
  chipLabelSelected: {
    color: colors.lime,
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: spacing.md,
  },
  listEmpty: {
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingLabel: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
  inlineError: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  inlineRetry: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.9,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
  },
  cardTitle: {
    flex: 1,
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  fieldIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
  },
  fieldCopy: {
    flex: 1,
    gap: 1,
  },
  fieldLabel: {
    color: colors.textMuted,
    fontSize: 12,
  },
  fieldValue: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '600',
  },
  separator: {
    height: spacing.sm + spacing.xs,
  },
  action: {
    alignSelf: 'stretch',
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
    paddingVertical: spacing.sm,
    paddingStart: spacing.md,
    paddingEnd: spacing.md,
  },
  actionLabel: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: '700',
  },
})
