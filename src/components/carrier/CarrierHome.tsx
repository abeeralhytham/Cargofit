import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { resolveCarrierVerificationStatus } from '@/lib/carrier-verification'
import { listActiveCarrierShipments } from '@/lib/preview-carrier-shipments'
import { listCarrierActiveShipments, type ActiveShipmentRow } from '@/lib/queries/shipments'
import type { RequestStatus } from '@/lib/queries/requests'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

function firstName(fullName: string | undefined) {
  const name = fullName?.trim().split(/\s+/)[0]
  return name || t('preview.userName')
}

function openVehicles() {
  router.push('/carrier/my-vehicles')
}

function openTrips() {
  router.push('/carrier/my-trips')
}

function openBrowse() {
  router.push('/carrier/browse')
}

function openOffers() {
  router.push('/carrier/my-offers')
}

function openShipment(id: string) {
  router.push({ pathname: '/carrier/shipments/[id]', params: { id } })
}

export function CarrierHome() {
  const { isPreview, profile } = useAuth()
  const carrierId = profile?.id
  const previewMode = isPreview || carrierId === 'preview' || !isSupabaseConfigured
  const initial = firstName(profile?.full_name).slice(0, 1).toUpperCase()
  const verification =
    profile?.role === 'carrier'
      ? resolveCarrierVerificationStatus(profile.carrierVerificationStatus, profile.carrierVerified)
      : 'verified'
  const showVerificationNotice = verification === 'pending' || verification === 'rejected'
  const [shipments, setShipments] = useState<ActiveShipmentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
      let active = true
      setLoading(true)
      setError(null)

      async function run() {
        try {
          const rows = previewMode
            ? listActiveCarrierShipments().map((row) => ({
                shipment_id: row.shipment_id,
                pickup_city: row.pickup_city,
                delivery_city: row.delivery_city,
                status: row.status as RequestStatus,
                trip_id: row.trip_id ?? '',
              }))
            : await listCarrierActiveShipments(carrierId ?? '')
          if (!active) {
            return
          }
          setShipments(rows)
        } catch {
          if (!active) {
            return
          }
          setShipments([])
          setError(t('carrier.shipmentsErrorMessage'))
        } finally {
          if (active) {
            setLoading(false)
          }
        }
      }

      void run()
      return () => {
        active = false
      }
  }, [carrierId, previewMode])

  useFocusEffect(load)

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.hello}>
            {t('carrier.homeHello')}, {firstName(profile?.full_name)}
          </Text>
          <Text style={styles.areaLabel}>{t('carrier.homeAreaLabel')}</Text>
          <Text style={styles.area}>{t('carrier.homeArea')}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('tabs.profile')}
          onPress={() => router.push('/carrier/profile')}
          style={styles.avatar}
        >
          <Text style={styles.avatarLabel}>{initial}</Text>
        </Pressable>
      </View>

      {showVerificationNotice ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('carrier.openVerification')}
          onPress={() => router.push('/carrier/verification')}
          style={[styles.notice, verification === 'rejected' ? styles.noticeRejected : null]}
        >
          <Text
            style={[
              styles.noticeBadge,
              verification === 'rejected' ? styles.noticeBadgeRejected : null,
            ]}
          >
            {verification === 'rejected' ? t('carrier.rejectedStatus') : t('carrier.pendingVerification')}
          </Text>
          <Text style={styles.noticeTitle}>
            {verification === 'rejected'
              ? t('carrier.rejectedNoticeTitle')
              : t('carrier.verificationNoticeTitle')}
          </Text>
          <Text style={styles.noticeBody}>
            {verification === 'rejected'
              ? t('carrier.rejectedNoticeMessage')
              : t('carrier.verificationNoticeMessage')}
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.shipmentsCard}>
        <Text style={styles.shipmentsTitle}>{t('carrier.activeShipmentsTitle')}</Text>
        <Text style={styles.shipmentsHint}>{t('carrier.activeShipmentsHint')}</Text>
        {loading ? (
          <View style={styles.shipmentsStatus}>
            <ActivityIndicator color={colors.petrol} />
            <Text style={styles.shipmentsHint}>{t('carrier.shipmentsLoading')}</Text>
          </View>
        ) : error ? (
          <View style={styles.shipmentsStatus}>
            <EmptyState title={t('carrier.shipmentsErrorTitle')} message={error} />
            <Pressable
              accessibilityRole="button"
              onPress={() => void load()}
              style={styles.retry}
            >
              <Text style={styles.retryLabel}>{t('customer.retry')}</Text>
            </Pressable>
          </View>
        ) : shipments.length === 0 ? (
          <Text style={styles.shipmentsHint}>{t('carrier.noActiveShipments')}</Text>
        ) : (
          shipments.map((row) => (
            <Pressable
              key={row.shipment_id}
              accessibilityRole="button"
              accessibilityLabel={`${t('carrier.openShipment')} ${row.shipment_id}`}
              onPress={() => openShipment(row.shipment_id)}
              style={({ pressed }) => [styles.shipmentRow, pressed ? styles.pressed : null]}
            >
              <View style={styles.shipmentCopy}>
                <Text style={styles.shipmentId}>{row.shipment_id}</Text>
                <Text style={styles.shipmentRoute}>
                  {row.pickup_city} {t('customer.routeArrow')} {row.delivery_city}
                </Text>
                <StatusBadge kind="request" value={row.status} />
              </View>
              <SymbolView
                name={{ ios: 'chevron.forward', android: 'chevron_right', web: 'chevron_right' }}
                tintColor={colors.petrol}
                size={16}
              />
            </Pressable>
          ))
        )}
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('carrier.tripsCard')}
          onPress={openTrips}
          style={[styles.action, styles.actionPrimary]}
        >
          <View style={styles.actionIconPrimary}>
            <SymbolView
              name={{ ios: 'map.fill', android: 'map', web: 'map' }}
              tintColor={colors.petrol}
              size={20}
            />
          </View>
          <Text style={styles.actionTitleLight}>{t('carrier.tripsCard')}</Text>
          <Text style={styles.actionHintLight}>{t('carrier.tripsCardHint')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('carrier.vehiclesCard')}
          onPress={openVehicles}
          style={[styles.action, styles.actionSecondary]}
        >
          <View style={styles.actionIconSecondary}>
            <SymbolView
              name={{ ios: 'truck.box.fill', android: 'local_shipping', web: 'local_shipping' }}
              tintColor={colors.petrol}
              size={20}
            />
          </View>
          <Text style={styles.actionTitle}>{t('carrier.vehiclesCard')}</Text>
          <Text style={styles.actionHint}>{t('carrier.vehiclesCardHint')}</Text>
        </Pressable>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('carrier.offersCard')}
          onPress={openOffers}
          style={[styles.action, styles.actionSecondary]}
        >
          <View style={styles.actionIconSecondary}>
            <SymbolView
              name={{ ios: 'tag.fill', android: 'sell', web: 'sell' }}
              tintColor={colors.petrol}
              size={20}
            />
          </View>
          <Text style={styles.actionTitle}>{t('carrier.offersCard')}</Text>
          <Text style={styles.actionHint}>{t('carrier.offersCardHint')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('carrier.browseCard')}
          onPress={openBrowse}
          style={[styles.action, styles.actionSecondary]}
        >
          <View style={styles.actionIconSecondary}>
            <SymbolView
              name={{ ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' }}
              tintColor={colors.petrol}
              size={20}
            />
          </View>
          <Text style={styles.actionTitle}>{t('carrier.browseCard')}</Text>
          <Text style={styles.actionHint}>{t('carrier.browseCardHint')}</Text>
        </Pressable>
      </View>
    </ScrollView>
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
  shipmentsCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
  },
  shipmentsTitle: {
    color: colors.petrol,
    fontSize: 17,
    fontWeight: '700',
  },
  shipmentsStatus: {
    gap: spacing.sm,
    alignItems: 'center',
  },
  retry: {
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    backgroundColor: colors.petrol,
  },
  retryLabel: {
    color: colors.lime,
    fontSize: 15,
    fontWeight: '700',
  },
  shipmentsHint: {
    color: '#5E7A80',
    fontSize: 13,
  },
  shipmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  shipmentCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  shipmentId: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
  shipmentRoute: {
    color: '#5E7A80',
    fontSize: 13,
  },
  pressed: {
    opacity: 0.88,
  },
  notice: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.lime,
  },
  noticeRejected: {
    borderColor: colors.danger,
  },
  noticeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.lime,
    color: colors.petrol,
    overflow: 'hidden',
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
    fontSize: 12,
    fontWeight: '700',
  },
  noticeBadgeRejected: {
    backgroundColor: colors.danger,
    color: '#FFFFFF',
  },
  noticeTitle: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  noticeBody: {
    color: '#5E7A80',
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  hello: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '600',
  },
  areaLabel: {
    marginTop: spacing.xs,
    color: '#5E7A80',
    fontSize: 13,
  },
  area: {
    color: colors.petrol,
    fontSize: 28,
    fontWeight: '700',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
  },
  avatarLabel: {
    color: colors.petrol,
    fontSize: 18,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm + spacing.xs,
  },
  action: {
    flex: 1,
    minHeight: 136,
    borderRadius: 26,
    padding: spacing.md,
    justifyContent: 'flex-end',
    gap: spacing.xs,
  },
  actionPrimary: {
    backgroundColor: colors.petrol,
  },
  actionSecondary: {
    backgroundColor: colors.surface,
  },
  actionIconPrimary: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
    marginBottom: spacing.sm,
  },
  actionIconSecondary: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
    marginBottom: spacing.sm,
  },
  actionTitle: {
    color: colors.petrol,
    fontSize: 17,
    fontWeight: '700',
  },
  actionTitleLight: {
    color: colors.ice,
    fontSize: 17,
    fontWeight: '700',
  },
  actionHint: {
    color: '#5E7A80',
    fontSize: 13,
  },
  actionHintLight: {
    color: colors.lime,
    fontSize: 13,
  },
})
