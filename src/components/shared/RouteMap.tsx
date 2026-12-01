import { Image } from 'expo-image'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native'

import { loadCityCoordinates, matchCityName, type CityCoordinate } from '@/lib/city-coordinates'
import { buildRouteMapUrl } from '@/lib/mapbox-static'
import { mapboxPublicToken } from '@/lib/mapbox-token'
import { type AppLocale } from '@/lib/i18n'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useAppLocale } from '@/providers/locale-provider'
import { colors } from '@/theme/colors'
import { radius, spacing } from '@/theme/spacing'
import { text } from '@/theme/typography'

type RouteMapProps = {
  pickupCity: string
  destinationCity: string
}

const MAP_ASPECT = 2
const MAX_MAP_PX = 1280
const IMAGE_LOAD_TIMEOUT_MS = 10_000

function cityLabel(city: CityCoordinate, locale: AppLocale): string {
  if (locale === 'ar' && city.nameAr !== '') {
    return city.nameAr
  }
  return city.nameEn
}

/** Read-only straight-line map. Renders nothing when the token, cities, or image are missing. */
export function RouteMap({ pickupCity, destinationCity }: RouteMapProps) {
  const { locale, t } = useAppLocale()
  const [cities, setCities] = useState<readonly CityCoordinate[] | null>(null)
  const [frameWidth, setFrameWidth] = useState(0)
  const [imageFailed, setImageFailed] = useState(false)
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  const routeKey = `${pickupCity}\0${destinationCity}`
  const [seenRoute, setSeenRoute] = useState(routeKey)

  if (seenRoute !== routeKey) {
    setSeenRoute(routeKey)
    setImageFailed(false)
    setLoadedUrl(null)
  }

  useEffect(() => {
    if (mapboxPublicToken === null || !isSupabaseConfigured) {
      return
    }
    let active = true
    void loadCityCoordinates().then((rows) => {
      if (active) {
        setCities(rows)
      }
    })
    return () => {
      active = false
    }
  }, [routeKey])

  const tokenMissing = mapboxPublicToken === null || !isSupabaseConfigured
  const pickup = cities ? matchCityName(pickupCity, cities) : null
  const destination = cities ? matchCityName(destinationCity, cities) : null
  const widthPx = Math.min(Math.max(frameWidth, 0), MAX_MAP_PX)
  const heightPx = widthPx > 0 ? Math.max(1, Math.round(widthPx / MAP_ASPECT)) : 0
  const url =
    !tokenMissing && !imageFailed && pickup && destination && mapboxPublicToken && widthPx > 0
      ? buildRouteMapUrl({
          pickup,
          destination,
          width: widthPx,
          height: heightPx,
          token: mapboxPublicToken,
          dark: false,
        })
      : null

  useEffect(() => {
    if (!url || loadedUrl === url) {
      return
    }
    const timer = setTimeout(() => setImageFailed(true), IMAGE_LOAD_TIMEOUT_MS)
    return () => clearTimeout(timer)
  }, [loadedUrl, url])

  if (tokenMissing || imageFailed) {
    return null
  }
  if (cities && (pickup === null || destination === null)) {
    return null
  }
  const caption =
    pickup && destination
      ? `${cityLabel(pickup, locale)} ${t('customer.routeArrow')} ${cityLabel(destination, locale)}`
      : null

  function onFrameLayout(event: LayoutChangeEvent) {
    const next = Math.round(event.nativeEvent.layout.width)
    setFrameWidth((current) => (current === next ? current : next))
  }

  return (
    <View style={styles.card}>
      <View style={styles.frame} onLayout={onFrameLayout}>
        {url && pickup && destination ? (
          <Image
            accessibilityRole="image"
            accessibilityLabel={t('common.routeMapLabel', {
              pickup: cityLabel(pickup, locale),
              destination: cityLabel(destination, locale),
            })}
            source={{ uri: url }}
            style={styles.fill}
            contentFit="cover"
            onLoad={() => setLoadedUrl(url)}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View
            accessibilityRole="image"
            accessibilityLabel={t('common.routeMapLoading')}
            style={styles.fill}
          />
        )}
      </View>
      {caption ? <Text style={text.caption}>{caption}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: spacing.md,
    gap: spacing.sm,
  },
  frame: {
    width: '100%',
    aspectRatio: MAP_ASPECT,
    borderRadius: radius,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  fill: {
    width: '100%',
    height: '100%',
  },
})
