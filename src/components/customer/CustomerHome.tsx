import { t } from '@/lib/i18n'
import { router, useFocusEffect } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { StatusBadge } from '@/components/shared/StatusBadge'
import { EmptyState } from '@/components/ui/EmptyState'
import { statusMeta } from '@/lib/constants'
import { formatDate, formatShipmentRef, formatWeight } from '@/lib/format'
import {
  getPreviewCustomerRequests,
  getPreviewRequestDetail,
  pickCurrentRequestId,
} from '@/lib/preview-requests'
import {
  getCustomerRequest,
  listCustomerRequests,
  type CustomerRequestDetail,
  type CustomerRequestSummary,
} from '@/lib/queries/requests'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

function shipmentNumber(refNo: number | null): string {
  return formatShipmentRef(refNo) || t('common.emptyValue')
}

type HomeShipment = {
  id: string
  refNo: number | null
  cargo: string
  fromCity: string
  toCity: string
  createdAt: string
  estimatedAt: string
  status: CustomerRequestSummary['status']
  offerCount: number
  packageCount: number
  weightKg: number
}

function firstName(fullName: string | undefined) {
  const name = fullName?.trim().split(/\s+/)[0]
  return name || t('preview.userName')
}

function packageLabel(count: number) {
  const unit = count === 1 ? t('customer.packageOne') : t('customer.packageMany')
  return `${count} ${unit}`
}

function routeLabel(request: HomeShipment) {
  if (request.offerCount > 0) {
    return `${request.offerCount} ${t('customer.offers')}`
  }
  return statusMeta('request', request.status).label
}

function openRequest(id: string) {
  router.push({
    pathname: '/customer/requests/[id]',
    params: { id },
  })
}

function openMyRequests() {
  router.push('/customer/my-requests')
}

function fromSummary(row: CustomerRequestSummary): HomeShipment {
  return {
    id: row.id,
    refNo: row.refNo,
    cargo: t('customer.packagesTitle'),
    fromCity: row.pickupCity,
    toCity: row.destinationCity,
    createdAt: row.preferredPickupDate,
    estimatedAt: row.preferredPickupDate,
    status: row.status,
    offerCount: row.offersCount,
    packageCount: 0,
    weightKg: 0,
  }
}

function toHomeShipment(detail: CustomerRequestDetail): HomeShipment {
  const packageCount = detail.packages.reduce((sum, item) => sum + item.quantity, 0)
  const weightKg = detail.packages.reduce((sum, item) => sum + item.weightKg * item.quantity, 0)
  const cargo = detail.packages[0]?.description.trim() || t('customer.packagesTitle')
  return {
    id: detail.id,
    refNo: detail.refNo,
    cargo,
    fromCity: detail.pickupCity,
    toCity: detail.destinationCity,
    createdAt: detail.createdAt.trim() !== '' ? detail.createdAt : detail.preferredPickupDate,
    estimatedAt: detail.preferredPickupDate,
    status: detail.status,
    offerCount: detail.offersCount,
    packageCount,
    weightKg,
  }
}

export function CustomerHome() {
  const { isPreview, profile } = useAuth()
  const customerId = profile?.id
  const previewMode = isPreview || customerId === 'preview' || !isSupabaseConfigured
  const [current, setCurrent] = useState<HomeShipment | null>(null)
  const [recent, setRecent] = useState<HomeShipment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const initial = firstName(profile?.full_name).slice(0, 1).toUpperCase()

  const load = useCallback(() => {
      let active = true
      setLoading(true)
      setError(null)

      async function run() {
        try {
          if (previewMode) {
            const rows = getPreviewCustomerRequests()
            const currentId = pickCurrentRequestId(rows)
            const currentDetail = currentId ? getPreviewRequestDetail(currentId) : null
            if (!active) {
              return
            }
            setCurrent(currentDetail ? toHomeShipment(currentDetail) : null)
            setRecent(
              rows
                .slice(0, 3)
                .map((row) => getPreviewRequestDetail(row.id))
                .filter((row): row is CustomerRequestDetail => row !== null)
                .map(toHomeShipment),
            )
            return
          }

          const rows = await listCustomerRequests(customerId ?? '')
          const currentId = pickCurrentRequestId(rows)
          const shown = rows.slice(0, 3)
          const ids = [...new Set([currentId, ...shown.map((row) => row.id)].filter((id): id is string => id !== null))]
          const details = new Map<string, CustomerRequestDetail | null>()
          await Promise.all(
            ids.map(async (id) => {
              try {
                details.set(id, await getCustomerRequest(customerId ?? '', id))
              } catch {
                details.set(id, null)
              }
            }),
          )
          const shipmentFor = (row: CustomerRequestSummary) => {
            const detail = details.get(row.id)
            return detail ? toHomeShipment(detail) : fromSummary(row)
          }
          if (!active) {
            return
          }
          const currentRow = rows.find((row) => row.id === currentId) ?? null
          setCurrent(currentRow ? shipmentFor(currentRow) : null)
          setRecent(shown.map(shipmentFor))
        } catch {
          if (!active) {
            return
          }
          setCurrent(null)
          setRecent([])
          setError(t('customer.requestsErrorMessage'))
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
  }, [customerId, previewMode])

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
            {t('customer.homeHello')}, {firstName(profile?.full_name)}
          </Text>
          <Text style={styles.areaLabel}>{t('customer.homeAreaLabel')}</Text>
          <Text style={styles.area}>{t('customer.homeArea')}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('tabs.profile')}
          onPress={() => router.push('/customer/profile')}
          style={styles.avatar}
        >
          <Text style={styles.avatarLabel}>{initial}</Text>
        </Pressable>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/customer/new-request')}
          style={[styles.action, styles.actionPrimary]}
        >
          <View style={styles.actionIconPrimary}>
            <Text style={styles.actionIconPrimaryLabel}>+</Text>
          </View>
          <Text style={styles.actionTitleLight}>{t('customer.newRequestCard')}</Text>
          <Text style={styles.actionHintLight}>{t('customer.newRequestCardHint')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => (current ? openRequest(current.id) : openMyRequests())}
          style={[styles.action, styles.actionSecondary]}
        >
          <View style={styles.actionIconSecondary}>
            <Text style={styles.actionIconSecondaryLabel}>{t('customer.currencyCode')}</Text>
          </View>
          <Text style={styles.actionTitle}>{t('customer.offersCard')}</Text>
          <Text style={styles.actionHint}>{t('customer.offersCardHint')}</Text>
        </Pressable>
      </View>

      {profile?.role === 'customer' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('customer.requestsTitle')}
          onPress={openMyRequests}
          style={styles.requestsEntry}
        >
          <View style={styles.requestsEntryIcon}>
            <SymbolView
              name={{ ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' }}
              tintColor={colors.petrol}
              size={20}
            />
          </View>
          <View style={styles.requestsEntryCopy}>
            <Text style={styles.actionTitle}>{t('customer.requestsTitle')}</Text>
            <Text style={styles.actionHint}>{t('customer.requestsHint')}</Text>
          </View>
          <SymbolView
            name={{ ios: 'chevron.forward', android: 'chevron_right', web: 'chevron_right' }}
            tintColor={colors.petrol}
            size={16}
          />
        </Pressable>
      ) : null}

      <Text style={styles.section}>{t('customer.currentShipment')}</Text>
      {loading ? (
        <View style={styles.heroLoading}>
          <ActivityIndicator color={colors.petrol} />
          <Text style={styles.meta}>{t('customer.loadingRequests')}</Text>
        </View>
      ) : error ? (
        <View style={styles.hero}>
          <EmptyState title={t('customer.requestsErrorTitle')} message={error} />
          <Pressable
            accessibilityRole="button"
            onPress={() => void load()}
            style={styles.retry}
          >
            <Text style={styles.retryLabel}>{t('customer.retry')}</Text>
          </Pressable>
        </View>
      ) : current ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('customer.currentShipment')} ${shipmentNumber(current.refNo)}`}
          onPress={() => openRequest(current.id)}
          style={styles.hero}
        >
          <View style={styles.heroTop}>
            <View style={styles.parcel}>
              <View style={styles.parcelLid} />
              <View style={styles.parcelBody} />
            </View>
            <View style={styles.heroCopy}>
              <Text style={styles.requestId}>
                {t('customer.requestIdLabel')}: {shipmentNumber(current.refNo)}
              </Text>
              <Text style={styles.cargo}>{current.cargo}</Text>
            </View>
            <StatusBadge kind="request" value={current.status} />
          </View>
          <RouteTrack request={current} />
          <Text style={styles.meta}>
            {packageLabel(current.packageCount)} · {formatWeight(current.weightKg)}
          </Text>
        </Pressable>
      ) : (
        <View style={styles.hero}>
          <Text style={styles.cargo}>{t('customer.emptyMessage')}</Text>
        </View>
      )}

      {!loading && !error ? <Text style={styles.section}>{t('customer.requestsTitle')}</Text> : null}
      {!loading && !error && recent.length === 0 ? (
        <View style={styles.hero}>
          <EmptyState title={t('customer.emptyTitle')} message={t('customer.emptyMessage')} />
        </View>
      ) : null}
      {!loading && !error
        ? recent.map((request) => (
        <Pressable
          key={request.id}
          accessibilityRole="button"
          onPress={() => openRequest(request.id)}
          style={styles.row}
        >
          <View style={styles.rowMark}>
            <Text style={styles.rowMarkLabel}>{request.toCity.slice(0, 1)}</Text>
          </View>
          <View style={styles.rowCopy}>
            <Text style={styles.requestId}>
              {t('customer.requestIdLabel')}: {shipmentNumber(request.refNo)}
            </Text>
            <Text style={styles.rowRoute} numberOfLines={1}>
              {request.fromCity} {t('customer.routeArrow')} {request.toCity}
            </Text>
            <Text style={styles.meta}>{request.cargo}</Text>
          </View>
          <StatusBadge kind="request" value={request.status} />
        </Pressable>
      ))
        : null}
    </ScrollView>
  )
}

function RouteTrack({ request }: { request: HomeShipment }) {
  return (
    <View style={styles.track}>
      <View style={styles.trackLine}>
        <View style={styles.dot} />
        <View style={styles.line} />
        <View style={styles.pill}>
          <Text style={styles.pillLabel}>{routeLabel(request)}</Text>
        </View>
        <View style={styles.line} />
        <View style={[styles.dot, styles.dotEnd]} />
      </View>
      <View style={styles.ends}>
        <View style={styles.end}>
          <Text style={styles.endCaption}>{t('customer.created')}</Text>
          <Text style={styles.endDate}>{formatDate(request.createdAt)}</Text>
          <Text style={styles.endCity}>{request.fromCity}</Text>
        </View>
        <View style={[styles.end, styles.endAlign]}>
          <Text style={styles.endCaption}>{t('customer.estimated')}</Text>
          <Text style={styles.endDate}>{formatDate(request.estimatedAt)}</Text>
          <Text style={styles.endCity}>{request.toCity}</Text>
        </View>
      </View>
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
  actionIconPrimaryLabel: {
    color: colors.petrol,
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 24,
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
  actionIconSecondaryLabel: {
    color: colors.petrol,
    fontSize: 11,
    fontWeight: '800',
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
  requestsEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 84,
    borderRadius: 26,
    backgroundColor: colors.surface,
    padding: spacing.md,
  },
  requestsEntryIcon: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
  },
  requestsEntryCopy: {
    flex: 1,
    gap: 2,
  },
  section: {
    color: colors.petrol,
    fontSize: 18,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  hero: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    padding: spacing.md,
    gap: spacing.md,
  },
  heroLoading: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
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
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroCopy: {
    flex: 1,
    gap: 2,
  },
  parcel: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.ice,
    alignItems: 'center',
    justifyContent: 'center',
  },
  parcelLid: {
    width: 18,
    height: 6,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: colors.petrol,
  },
  parcelBody: {
    width: 22,
    height: 14,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: colors.lime,
  },
  requestId: {
    color: colors.petrol,
    fontSize: 15,
    fontWeight: '700',
  },
  cargo: {
    color: '#5E7A80',
    fontSize: 13,
  },
  track: {
    gap: spacing.sm,
  },
  trackLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.petrol,
  },
  dotEnd: {
    backgroundColor: colors.lime,
    borderWidth: 2,
    borderColor: colors.petrol,
  },
  line: {
    flex: 1,
    height: 2,
    backgroundColor: '#D5E4E7',
  },
  pill: {
    borderRadius: 999,
    backgroundColor: colors.lime,
    paddingVertical: spacing.xs,
    paddingStart: spacing.sm,
    paddingEnd: spacing.sm,
  },
  pillLabel: {
    color: colors.petrol,
    fontSize: 12,
    fontWeight: '700',
  },
  ends: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  end: {
    flex: 1,
    gap: 2,
  },
  endAlign: {
    alignItems: 'flex-end',
  },
  endCaption: {
    color: '#5E7A80',
    fontSize: 12,
  },
  endDate: {
    color: colors.petrol,
    fontSize: 13,
    fontWeight: '600',
  },
  endCity: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '700',
  },
  meta: {
    color: '#5E7A80',
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
  },
  rowMark: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ice,
  },
  rowMarkLabel: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  rowRoute: {
    color: colors.petrol,
    fontSize: 13,
  },
})
