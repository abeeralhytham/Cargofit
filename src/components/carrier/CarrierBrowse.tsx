import { en } from '@/lib/i18n/en'
import { router, useFocusEffect, type Href } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useCallback, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'

import { EmptyState } from '@/components/ui/EmptyState'
import { formatDate, formatDistanceKm, formatVolume, formatWeight } from '@/lib/format'
import { listPreviewCarrierTrips, listPreviewCompatibleRequests } from '@/lib/preview-compatible'
import {
  extraDistanceKm,
  listActiveTrips,
  listCompatibleRequests,
  type CarrierTrip,
  type CompatibleRequest,
} from '@/lib/queries/trips'
import { useAuth } from '@/providers/auth-provider'
import { colors } from '@/theme/colors'
import { spacing } from '@/theme/spacing'

type LoadMode = 'initial' | 'pull' | 'focus'

function packageLabel(count: number) {
  const unit = count === 1 ? en.customer.packageOne : en.customer.packageMany
  return `${Math.round(count)} ${unit}`
}

function openRequest(tripId: string, requestId: string) {
  router.push({
    pathname: '/(carrier)/requests/[id]',
    params: { id: requestId, tripId },
  } as Href)
}

export function CarrierBrowse() {
  const { isPreview, profile } = useAuth()
  const carrierId = profile?.id
  const [trips, setTrips] = useState<CarrierTrip[] | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [requests, setRequests] = useState<CompatibleRequest[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const selectedRef = useRef<string | null>(null)
  const seq = useRef(0)
  const nextMode = useRef<LoadMode>('initial')

  const load = useCallback(
    async (mode: LoadMode, preferredId?: string) => {
      const ticket = ++seq.current
      if (mode === 'pull') {
        setRefreshing(true)
      } else if (mode === 'initial') {
        setLoading(true)
      }
      setError(null)

      try {
        const nextTrips =
          isPreview || carrierId === 'preview' ? listPreviewCarrierTrips() : await listActiveTrips(carrierId ?? '')
        if (ticket !== seq.current) {
          return
        }
        const wanted = preferredId ?? selectedRef.current
        const nextId = nextTrips.some((trip) => trip.id === wanted) ? wanted : (nextTrips[0]?.id ?? null)
        selectedRef.current = nextId
        setTrips(nextTrips)
        setSelectedId(nextId)
        if (!nextId) {
          setRequests([])
          return
        }
        const nextRequests =
          isPreview || carrierId === 'preview'
            ? listPreviewCompatibleRequests(nextId)
            : await listCompatibleRequests(nextId)
        if (ticket !== seq.current) {
          return
        }
        setRequests(nextRequests)
      } catch (err) {
        if (ticket !== seq.current) {
          return
        }
        const message = err instanceof Error && err.message.trim() !== '' ? err.message : en.customer.requestsErrorMessage
        setError(message)
      } finally {
        if (ticket === seq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [carrierId, isPreview],
  )

  useFocusEffect(
    useCallback(() => {
      const mode = nextMode.current
      nextMode.current = 'focus'
      void load(mode)
    }, [load]),
  )

  function chooseTrip(id: string) {
    setPickerOpen(false)
    if (id === selectedRef.current) {
      return
    }
    selectedRef.current = id
    setSelectedId(id)
    setRequests(null)
    void load('focus', id)
  }

  const selected = trips?.find((trip) => trip.id === selectedId) ?? null

  return (
    <View style={styles.root}>
      <Text style={styles.pageTitle}>{en.carrier.browseTitle}</Text>

      {loading && trips === null ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.petrol} />
          <Text style={styles.loadingLabel}>{en.carrier.browseLoading}</Text>
        </View>
      ) : error && trips === null ? (
        <View style={styles.center}>
          <EmptyState title={en.carrier.browseErrorTitle} message={error} />
          <ActionButton label={en.customer.retry} onPress={() => void load('initial')} />
        </View>
      ) : trips !== null && trips.length === 0 ? (
        <View style={styles.center}>
          <View style={styles.emptyCard}>
            <EmptyState title={en.carrier.browseNoTripsTitle} message={en.carrier.browseNoTripsMessage} />
          </View>
          <ActionButton label={en.carrier.createTrip} onPress={() => router.push('/(carrier)/add-trip')} />
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load('pull')}
              tintColor={colors.petrol}
              colors={[colors.petrol]}
            />
          }
        >
          {selected ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={en.carrier.browseSelectTrip}
              onPress={() => setPickerOpen(true)}
              style={styles.selector}
            >
              <View style={styles.selectorCopy}>
                <Text style={styles.selectorLabel}>{en.carrier.browseSelectTrip}</Text>
                <Text style={styles.selectorRoute}>
                  {selected.originCity} {en.customer.routeArrow} {selected.destinationCity}
                </Text>
                <Text style={styles.selectorMeta}>
                  {formatDate(selected.departureAt)} · {en.carrier.browseAvailable}: {formatWeight(selected.availableWeightKg)} ·{' '}
                  {formatVolume(selected.availableVolumeM3)}
                </Text>
              </View>
              <SymbolView
                name={{ ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }}
                tintColor={colors.petrol}
                size={22}
              />
            </Pressable>
          ) : null}

          <View style={styles.sectionRow}>
            <View style={styles.activePill}>
              <Text style={styles.activePillLabel}>{en.carrier.browseActiveTrip}</Text>
            </View>
            <Text style={styles.sectionCount}>
              {en.carrier.browseTitle} {requests?.length ?? 0}
            </Text>
          </View>

          {error ? (
            <View style={styles.inlineError}>
              <Text style={styles.error}>{error}</Text>
              <Pressable accessibilityRole="button" onPress={() => void load('initial')}>
                <Text style={styles.retry}>{en.customer.retry}</Text>
              </Pressable>
            </View>
          ) : null}

          {requests === null ? (
            <View style={styles.inlineLoading}>
              <ActivityIndicator color={colors.petrol} />
              <Text style={styles.loadingLabel}>{en.carrier.browseLoading}</Text>
            </View>
          ) : requests.length === 0 ? (
            <View style={styles.emptyCard}>
              <EmptyState title={en.carrier.browseEmptyTitle} message={en.carrier.browseEmptyMessage} />
            </View>
          ) : (
            requests.map((request) => (
              <RequestCard
                key={request.requestId}
                request={request}
                onPress={() => selectedId && openRequest(selectedId, request.requestId)}
              />
            ))
          )}
        </ScrollView>
      )}

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={en.carrier.browseClose}
            onPress={() => setPickerOpen(false)}
            style={styles.backdropDismiss}
          />
          <View style={styles.sheet} onStartShouldSetResponder={() => true}>
            <Text style={styles.sheetTitle}>{en.carrier.browseSelectTrip}</Text>
            {(trips ?? []).map((trip) => {
              const selectedTrip = trip.id === selectedId
              return (
                <Pressable
                  key={trip.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedTrip }}
                  onPress={() => chooseTrip(trip.id)}
                  style={[styles.option, selectedTrip ? styles.optionSelected : null]}
                >
                  <Text style={[styles.optionRoute, selectedTrip ? styles.optionRouteSelected : null]}>
                    {trip.originCity} {en.customer.routeArrow} {trip.destinationCity}
                  </Text>
                  <Text style={[styles.optionMeta, selectedTrip ? styles.optionMetaSelected : null]}>
                    {formatDate(trip.departureAt)} · {formatWeight(trip.availableWeightKg)} · {formatVolume(trip.availableVolumeM3)}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>
      </Modal>
    </View>
  )
}

function RequestCard({ request, onPress }: { request: CompatibleRequest; onPress: () => void }) {
  const submitted = request.offerSent
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${request.pickupCity} to ${request.destinationCity}. ${
        submitted ? en.carrier.browseOfferSubmitted : en.carrier.browseCompatible
      }`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}
    >
      <View style={styles.cardTop}>
        <View style={[styles.statusPill, submitted ? styles.statusSubmitted : styles.statusCompatible]}>
          <Text style={[styles.statusLabel, submitted ? styles.statusSubmittedLabel : styles.statusCompatibleLabel]}>
            {submitted ? en.carrier.browseOfferSubmitted : en.carrier.browseCompatible}
          </Text>
        </View>
        <Text style={styles.requestId}>{request.requestId}</Text>
      </View>

      <View style={styles.routeRow}>
        <SymbolView
          name={{ ios: 'location.circle', android: 'my_location', web: 'my_location' }}
          tintColor={colors.petrol}
          size={16}
        />
        <Text style={styles.route}>
          {request.pickupCity} {en.customer.routeArrow} {request.destinationCity}
        </Text>
      </View>
      <Text style={styles.parcels}>{packageLabel(request.packageCount)}</Text>

      <View style={styles.stats}>
        <Stat label={en.carrier.browseExtraDistance} value={formatDistanceKm(extraDistanceKm(request))} />
        <Stat label={en.customer.volumeLabel} value={formatVolume(request.totalVolumeM3)} />
        <Stat label={en.customer.weightLabel} value={formatWeight(request.totalWeightKg)} />
      </View>

      <View style={styles.detailsButton}>
        <Text style={styles.detailsLabel}>
          {en.customer.routeArrow} {en.carrier.browseViewDetails}
        </Text>
      </View>
    </Pressable>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  )
}

function ActionButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.detailsButton}>
      <Text style={styles.detailsLabel}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: spacing.md,
  },
  pageTitle: {
    color: colors.petrol,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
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
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.md,
  },
  selectorCopy: {
    flex: 1,
    gap: 2,
  },
  selectorLabel: {
    color: '#7A9298',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  selectorRoute: {
    color: colors.petrol,
    fontSize: 18,
    fontWeight: '700',
  },
  selectorMeta: {
    color: '#5E7A80',
    fontSize: 13,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  activePill: {
    borderRadius: 999,
    backgroundColor: '#E7F8D8',
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  activePillLabel: {
    color: colors.success,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionCount: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  statusPill: {
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  statusCompatible: {
    backgroundColor: '#E7F8D8',
  },
  statusSubmitted: {
    backgroundColor: '#E8F1FF',
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusCompatibleLabel: {
    color: colors.success,
  },
  statusSubmittedLabel: {
    color: colors.info,
  },
  requestId: {
    color: '#7A9298',
    fontSize: 13,
    fontWeight: '600',
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  route: {
    color: colors.petrol,
    fontSize: 17,
    fontWeight: '700',
  },
  parcels: {
    color: '#5E7A80',
    fontSize: 13,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  statLabel: {
    color: '#7A9298',
    fontSize: 12,
  },
  statValue: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  detailsButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.petrol,
  },
  detailsLabel: {
    color: colors.lime,
    fontSize: 16,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.md,
  },
  inlineError: {
    gap: spacing.xs,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  retry: {
    color: colors.petrol,
    fontSize: 14,
    fontWeight: '700',
  },
  inlineLoading: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  pressed: {
    opacity: 0.92,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(16, 45, 53, 0.35)',
    justifyContent: 'flex-end',
    padding: spacing.md,
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  sheetTitle: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  option: {
    borderRadius: 16,
    padding: spacing.md,
    gap: 2,
    backgroundColor: colors.ice,
  },
  optionSelected: {
    backgroundColor: colors.petrol,
  },
  optionRoute: {
    color: colors.petrol,
    fontSize: 16,
    fontWeight: '700',
  },
  optionRouteSelected: {
    color: colors.lime,
  },
  optionMeta: {
    color: '#5E7A80',
    fontSize: 13,
  },
  optionMetaSelected: {
    color: colors.ice,
  },
})
