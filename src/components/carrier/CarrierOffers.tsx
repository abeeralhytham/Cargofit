import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { canSendOffer } from '@/lib/carrier-verification'
import { statusMeta } from '@/lib/constants'
import { formatDate, formatSAR, formatShipmentRef } from '@/lib/format'
import { listPreviewCarrierOffers } from '@/lib/preview-carrier-offers'
import { listCarrierOffers, type CarrierOffer, type OfferStatus } from '@/lib/queries/offers'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type StatusFilter = 'all' | OfferStatus

const FILTERS: StatusFilter[] = ['all', 'pending', 'accepted', 'rejected', 'withdrawn']

function openOffer(id: string) {
  router.push({ pathname: '/carrier/offers/[id]', params: { id } })
}

export function CarrierOffers() {
  const { session, isPreview, profile } = useAuth()
  const carrierId = profile?.id ?? ''
  const previewMode = session === null && (isPreview || carrierId === 'preview' || !isSupabaseConfigured)
  const locked = !canSendOffer(profile)
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [rows, setRows] = useState<CarrierOffer[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (locked) {
      return
    }
    if (previewMode) {
      setRows(listPreviewCarrierOffers(filter))
      setError(null)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const next = await listCarrierOffers(carrierId, filter === 'all' ? undefined : filter)
      setRows(next)
      setError(null)
    } catch (err) {
      setRows([])
      const message = err instanceof Error && err.message.trim() !== '' ? err.message : t('carrier.offersErrorMessage')
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [carrierId, filter, locked, previewMode])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  if (locked) {
    return (
      <View style={styles.emptyCard}>
        <EmptyState title={t('carrier.offersLockedTitle')} message={t('carrier.offersLockedMessage')} />
      </View>
    )
  }

  return (
    <View style={styles.root}>
      <Text style={styles.hint}>{t('carrier.offersHint')}</Text>
      <FilterBar value={filter} onChange={setFilter} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {loading && rows.length === 0 ? (
          <ActivityIndicator color={colors.petrol} />
        ) : error ? (
          <View style={styles.emptyCard}>
            <EmptyState title={t('carrier.offersErrorTitle')} message={error} />
            <Pressable accessibilityRole="button" onPress={() => void load()} style={styles.retry}>
              <Text style={styles.retryLabel}>{t('customer.retry')}</Text>
            </Pressable>
          </View>
        ) : rows.length === 0 ? (
          <View style={styles.emptyCard}>
            <EmptyState
              title={filter === 'all' ? t('carrier.offersEmptyTitle') : t('carrier.offersFilteredEmptyTitle')}
              message={
                filter === 'all' ? t('carrier.offersEmptyMessage') : t('carrier.offersFilteredEmptyMessage')
              }
            />
          </View>
        ) : (
          rows.map((offer) => <OfferCard key={offer.id} offer={offer} />)
        )}
      </ScrollView>
    </View>
  )
}

function FilterBar({
  value,
  onChange,
}: {
  value: StatusFilter
  onChange: (next: StatusFilter) => void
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
        const dot = item === 'all' ? colors.lime : statusMeta('offer', item).color
        return (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(item)}
            style={[styles.chip, selected ? styles.chipSelected : null]}
          >
            <View style={[styles.dot, { backgroundColor: dot }]} />
            <Text style={[styles.chipLabel, selected ? styles.chipLabelSelected : null]}>
              {item === 'all' ? t('carrier.offersFilterAll') : statusMeta('offer', item).label}
            </Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

function OfferCard({ offer }: { offer: CarrierOffer }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatShipmentRef(offer.refNo) || t('common.emptyValue')} ${offer.pickupCity} ${offer.destinationCity}`}
      onPress={() => openOffer(offer.id)}
      style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}
    >
      <View style={styles.cardTop}>
        <View style={styles.mark}>
          <SymbolView
            name={{ ios: 'tag.fill', android: 'sell', web: 'sell' }}
            tintColor={colors.petrol}
            size={18}
          />
        </View>
        <View style={styles.copy}>
          <Text style={styles.requestId}>
            {t('carrier.offersRequestLabel')} {formatShipmentRef(offer.refNo) || t('common.emptyValue')}
          </Text>
          <Text style={styles.route}>
            {offer.pickupCity} {t('customer.routeArrow')} {offer.destinationCity}
          </Text>
        </View>
        <StatusBadge kind="offer" value={offer.status} />
      </View>
      <View style={styles.metaRow}>
        <Text style={styles.price}>{formatSAR(offer.priceSar)}</Text>
        <Text style={styles.meta}>
          {t('carrier.offersSubmittedAt')}: {formatDate(offer.createdAt)}
        </Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: spacing.md,
  },
  hint: {
    color: '#5E7A80',
    fontSize: 14,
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
    fontWeight: '600',
  },
  chipLabelSelected: {
    color: colors.ice,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
  },
  retry: {
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  retryLabel: {
    color: colors.lime,
    fontSize: 15,
    fontWeight: '700',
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
  requestId: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  route: {
    color: '#5E7A80',
    fontSize: 13,
  },
  metaRow: {
    gap: 4,
  },
  price: {
    color: colors.petrol,
    fontSize: 18,
    fontWeight: '700',
  },
  meta: {
    color: '#5E7A80',
    fontSize: 13,
  },
  pressed: {
    opacity: 0.88,
  },
})
