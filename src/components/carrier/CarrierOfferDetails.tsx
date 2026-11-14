import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useCallback, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { navigateBack } from '@/components/shared/BackButton'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatDate, formatDateTime, formatSAR } from '@/lib/format'
import {
  getPreviewCarrierOffer,
  withdrawPreviewCarrierOffer,
  type PreviewCarrierOffer,
} from '@/lib/preview-carrier-offers'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

export function CarrierOfferDetails({ offerId }: { offerId: string }) {
  const [offer, setOffer] = useState<PreviewCarrierOffer | null>(null)
  const [confirmWithdraw, setConfirmWithdraw] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  useFocusEffect(
    useCallback(() => {
      setOffer(getPreviewCarrierOffer(offerId))
      setConfirmWithdraw(false)
      setNotice(null)
    }, [offerId]),
  )

  if (!offer) {
    return (
      <View style={styles.center}>
        <EmptyState title={t('carrier.offerNotFoundTitle')} message={t('carrier.offerNotFoundMessage')} />
        <Pressable
          accessibilityRole="button"
          onPress={() => navigateBack('/(carrier)/my-offers')}
          style={styles.primaryButton}
        >
          <Text style={styles.primaryLabel}>{t('carrier.offersTitle')}</Text>
        </Pressable>
      </View>
    )
  }

  function withdraw() {
    const next = withdrawPreviewCarrierOffer(offerId)
    if (!next) {
      setConfirmWithdraw(false)
      return
    }
    setOffer(next)
    setConfirmWithdraw(false)
    setNotice(t('carrier.offerWithdrawnNotice'))
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.mark}>
            <SymbolView
              name={{ ios: 'tag.fill', android: 'sell', web: 'sell' }}
              tintColor={colors.petrol}
              size={20}
            />
          </View>
          <View style={styles.copy}>
            <Text style={styles.requestId}>
              {t('carrier.offersRequestLabel')} #{offer.requestId}
            </Text>
            <Text style={styles.route}>
              {offer.pickupCity} {t('customer.routeArrow')} {offer.destinationCity}
            </Text>
          </View>
          <StatusBadge kind="offer" value={offer.status} />
        </View>

        <DetailLine label={t('carrier.offersPriceLabel')} value={formatSAR(offer.priceSar)} strong />
        <DetailLine label={t('carrier.offersSubmittedAt')} value={formatDate(offer.createdAt)} />
        <DetailLine label={t('carrier.offersProposedPickup')} value={formatDateTime(offer.proposedPickupAt)} />
        <DetailLine label={t('carrier.offersTripLabel')} value={`#${offer.tripId}`} />
        <DetailLine label={t('carrier.offersPickupCity')} value={offer.pickupCity} />
        <DetailLine label={t('carrier.offersDeliveryCity')} value={offer.destinationCity} />
      </View>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      {offer.status === 'pending' && !confirmWithdraw ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('carrier.withdrawOffer')}
          onPress={() => setConfirmWithdraw(true)}
          style={({ pressed }) => [styles.dangerButton, pressed ? styles.pressed : null]}
        >
          <Text style={styles.dangerLabel}>{t('carrier.withdrawOffer')}</Text>
        </Pressable>
      ) : null}

      {confirmWithdraw ? (
        <View style={styles.confirmCard}>
          <Text style={styles.confirmTitle}>{t('carrier.withdrawOfferTitle')}</Text>
          <Text style={styles.confirmBody}>{t('carrier.withdrawOfferMessage')}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={withdraw}
            style={({ pressed }) => [styles.dangerButton, pressed ? styles.pressed : null]}
          >
            <Text style={styles.dangerLabel}>{t('carrier.confirmWithdraw')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirmWithdraw(false)}
            style={({ pressed }) => [styles.secondaryButton, pressed ? styles.pressed : null]}
          >
            <Text style={styles.secondaryLabel}>{t('carrier.cancelWithdraw')}</Text>
          </Pressable>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace('/(carrier)/my-offers')}
        style={({ pressed }) => [styles.secondaryButton, pressed ? styles.pressed : null]}
      >
        <Text style={styles.secondaryLabel}>{t('carrier.backToOffers')}</Text>
      </Pressable>
    </ScrollView>
  )
}

function DetailLine({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={[styles.lineValue, strong ? styles.lineStrong : null]}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 44,
    height: 44,
    borderRadius: 16,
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
    fontSize: 18,
    fontWeight: '700',
  },
  route: {
    color: '#5E7A80',
    fontSize: 14,
  },
  line: {
    gap: 2,
  },
  lineLabel: {
    color: '#5E7A80',
    fontSize: 13,
  },
  lineValue: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '600',
  },
  lineStrong: {
    fontSize: 20,
    fontWeight: '700',
  },
  notice: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '600',
  },
  confirmCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
  },
  confirmTitle: {
    color: colors.petrol,
    fontSize: 17,
    fontWeight: '700',
  },
  confirmBody: {
    color: '#5E7A80',
    fontSize: 14,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  primaryLabel: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: '700',
  },
  dangerButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.danger,
  },
  dangerLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryLabel: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.88,
  },
})
