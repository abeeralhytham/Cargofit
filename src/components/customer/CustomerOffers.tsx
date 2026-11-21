import { t } from '@/lib/i18n'
import { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { SymbolView } from 'expo-symbols'

import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDate, formatSAR } from '@/lib/format'
import { loadMockOffers, type MockOffer } from '@/lib/preview-offers'
import { acceptPreviewShipmentOffer } from '@/lib/preview-requests'
import { acceptCustomerOffer, listCustomerOffers, type CustomerOffer } from '@/lib/queries/offers'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type Phase = 'loading' | 'ready' | 'error'

function availabilityText(offer: MockOffer): string | null {
  if (offer.availability === 'insufficient_capacity') {
    return t('customer.offerCapacity')
  }
  if (offer.availability === 'unavailable') {
    return t('customer.offerUnavailable')
  }
  return null
}

function canAccept(offer: MockOffer): boolean {
  return offer.status === 'pending' && offer.availability === 'available'
}

function toMockOffer(row: CustomerOffer): MockOffer {
  return {
    id: row.id,
    carrierName: row.carrierName,
    vehicleType: row.vehicleType,
    priceSar: row.priceSar,
    proposedPickupAt: row.proposedPickupAt,
    status: row.status,
    availability: 'available',
  }
}

export function CustomerOffers({
  requestId,
  shipmentRef = '',
  onAccepted,
}: {
  requestId: string
  /** Display number such as CF-000123. The request UUID stays in requestId. */
  shipmentRef?: string
  onAccepted?: () => void
}) {
  const [phase, setPhase] = useState<Phase>('loading')
  const [offers, setOffers] = useState<MockOffer[]>([])
  const [reload, setReload] = useState(0)
  const { session, isPreview, profile } = useAuth()
  // A real session always reads get_offers and calls accept_offer.
  // Preview offers run only when there is no session and Supabase is not configured.
  const previewMode = session === null && (isPreview || profile?.id === 'preview' || !isSupabaseConfigured)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [accepting, setAccepting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const requestKey = `${requestId}:${reload}`
  const [seenKey, setSeenKey] = useState(requestKey)
  const selected = offers.find((offer) => offer.id === confirmId) ?? null

  if (seenKey !== requestKey) {
    setSeenKey(requestKey)
    setPhase('loading')
    setOffers([])
    setConfirmId(null)
    setAccepting(false)
    setNotice(null)
    setActionError(null)
  }

  useEffect(() => {
    let active = true
    const loadOffers = previewMode
      ? loadMockOffers(requestId)
      : listCustomerOffers(requestId).then((rows) => rows.map(toMockOffer))
    void loadOffers
      .then((rows) => {
        if (!active) {
          return
        }
        setOffers(rows)
        setPhase('ready')
      })
      .catch(() => {
        if (!active) {
          return
        }
        setOffers([])
        setPhase('error')
      })
    return () => {
      active = false
    }
  }, [previewMode, requestId, reload])

  async function acceptSelected() {
    if (!selected || accepting) {
      return
    }
    setAccepting(true)
    setNotice(null)
    setActionError(null)
    try {
      if (previewMode) {
        setOffers(acceptPreviewShipmentOffer(requestId, selected.id))
      } else {
        await acceptCustomerOffer(selected.id)
        setOffers((current) =>
          current.map((offer) => (offer.id === selected.id ? { ...offer, status: 'accepted' } : offer)),
        )
        try {
          const rows = await listCustomerOffers(requestId)
          setOffers(rows.map(toMockOffer))
        } catch {
          // The accept already succeeded. Keep the local accepted row.
        }
      }
      setConfirmId(null)
      setNotice(t('customer.offerAccepted'))
      onAccepted?.()
    } catch {
      setConfirmId(null)
      setNotice(null)
      setActionError(t('customer.offerUnavailable'))
    } finally {
      setAccepting(false)
    }
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.heading}>
        <Text style={styles.section}>
          {t('customer.offersCompareTitle')}
          {shipmentRef.trim() !== '' ? ` · ${shipmentRef}` : ''}
        </Text>
        {phase === 'ready' && offers.length > 0 ? <Text style={styles.muted}>{t('customer.offersSortedByPrice')}</Text> : null}
      </View>

      {phase === 'loading' ? (
        <View style={styles.card}>
          <ActivityIndicator color={colors.petrol} />
          <Text style={styles.muted}>{t('customer.loadingOffers')}</Text>
        </View>
      ) : null}

      {phase === 'error' ? (
        <View style={styles.card}>
          <EmptyState title={t('customer.offersErrorTitle')} message={t('customer.offersErrorMessage')} />
          <Button label={t('customer.retry')} variant="brand" onPress={() => setReload((count) => count + 1)} />
        </View>
      ) : null}

      {phase === 'ready' && offers.length === 0 ? (
        <View style={styles.card}>
          <EmptyState title={t('customer.noOffersTitle')} message={t('customer.noOffersMessage')} />
        </View>
      ) : null}

      {phase === 'ready'
        ? offers.map((offer, index) => {
            const blocked = availabilityText(offer)
            const lowest = index === 0
            const selectedOffer = offer.status === 'accepted'
            return (
              <View key={offer.id} style={[styles.card, selectedOffer ? styles.selectedCard : null]}>
                {selectedOffer ? (
                  <View style={styles.selectedBadge}>
                    <Text style={styles.selectedLabel}>{t('customer.selectedOffer')}</Text>
                  </View>
                ) : null}
                <View style={styles.cardTop}>
                  <View style={styles.mark}>
                    <Text style={styles.rank}>{index + 1}</Text>
                  </View>
                  <View style={styles.priceCopy}>
                    <Text style={styles.caption}>{t('customer.offerPriceLabel')}</Text>
                    <Text style={styles.price}>{formatSAR(offer.priceSar)}</Text>
                    {lowest ? (
                      <View style={styles.lowestBadge}>
                        <Text style={styles.lowestLabel}>{t('customer.lowestPrice')}</Text>
                      </View>
                    ) : null}
                  </View>
                  <StatusBadge kind="offer" value={offer.status} />
                </View>
                <OfferLine
                  icon={{ ios: 'person.fill', android: 'person', web: 'person' }}
                  label={t('customer.carrierLabel')}
                  value={offer.carrierName}
                />
                <OfferLine
                  icon={{ ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' }}
                  label={t('customer.vehicleTypeLabel')}
                  value={offer.vehicleType}
                />
                <OfferLine
                  icon={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
                  label={t('customer.proposedPickupAtLabel')}
                  value={formatDate(offer.proposedPickupAt)}
                />
                {blocked ? <Text style={styles.blocked}>{blocked}</Text> : null}
                {canAccept(offer) ? (
                  <Button label={t('customer.acceptOffer')} variant="brand" onPress={() => setConfirmId(offer.id)} />
                ) : null}
              </View>
            )
          })
        : null}

      {notice ? <Text style={styles.note}>{notice}</Text> : null}
      {actionError ? <Text style={styles.blocked}>{actionError}</Text> : null}

      {selected ? (
        <View style={styles.card}>
          <Text style={styles.section}>{t('customer.acceptOfferTitle')}</Text>
          <Text style={styles.value}>
            {selected.carrierName} · {formatSAR(selected.priceSar)}
          </Text>
          <Text style={styles.muted}>{t('customer.acceptOfferMessage')}</Text>
          {accepting ? <ActivityIndicator color={colors.petrol} /> : null}
          <Button
            label={t('customer.confirmAccept')}
            variant="brand"
            onPress={() => void acceptSelected()}
            disabled={accepting}
          />
          <Button label={t('customer.keepComparing')} variant="secondary" onPress={() => setConfirmId(null)} />
        </View>
      ) : null}
    </View>
  )
}

function OfferLine({
  icon,
  label,
  value,
}: {
  icon: { ios: 'person.fill' | 'truck.box.fill' | 'calendar'; android: 'person' | 'local_shipping' | 'calendar_month'; web: 'person' | 'local_shipping' | 'calendar_month' }
  label: string
  value: string
}) {
  return (
    <View style={styles.line}>
      <View style={styles.mark}>
        <SymbolView name={icon} tintColor={colors.petrol} size={14} />
      </View>
      <View style={styles.lineCopy}>
        <Text style={styles.caption}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm + spacing.xs,
  },
  heading: {
    gap: 2,
  },
  section: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm + spacing.xs,
  },
  selectedCard: {
    borderWidth: 1.5,
    borderColor: colors.lime,
  },
  selectedBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.lime,
    borderRadius: 999,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  selectedLabel: {
    color: colors.petrol,
    fontSize: 12,
    fontWeight: '700',
  },
  lowestBadge: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    backgroundColor: colors.lime,
    borderRadius: 999,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
  },
  lowestLabel: {
    color: colors.petrol,
    fontSize: 11,
    fontWeight: '700',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
  },
  rank: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '700',
  },
  priceCopy: {
    flex: 1,
    gap: 2,
  },
  price: {
    color: colors.petrol,
    fontSize: 18,
    fontWeight: '700',
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  lineCopy: {
    flex: 1,
    gap: 2,
  },
  caption: {
    color: colors.textMuted,
    fontSize: 12,
  },
  value: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '600',
  },
  muted: {
    color: colors.textMuted,
    fontSize: 13,
  },
  note: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '600',
  },
  blocked: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
})
