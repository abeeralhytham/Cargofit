/**
 * Mapbox Static Images URL for a straight line between two cities.
 * Pure: no React and no network. The line is not a road route.
 */

import { colors } from '@/theme/colors'

export type RouteMapPoint = {
  lat: number
  lng: number
}

export type RouteMapUrlInput = {
  pickup: RouteMapPoint
  destination: RouteMapPoint
  width: number
  height: number
  token: string
  dark: boolean
}

const PICKUP_COLOR = colors.petrol.slice(1)
const DESTINATION_COLOR = colors.accent.slice(1)
const PATH_COLOR = colors.accent.slice(1)
const PATH_WIDTH = 3
const MAP_PADDING = 40
const MAX_IMAGE_PX = 1280

function imageSize(value: number): number {
  if (!Number.isFinite(value)) {
    return 1
  }
  return Math.min(MAX_IMAGE_PX, Math.max(1, Math.round(value)))
}

/** Padding on every side. Omitted when it would be larger than the image. */
function paddingQuery(width: number, height: number): string {
  const room = Math.floor((Math.min(width, height) - 1) / 2)
  if (room < 1) {
    return ''
  }
  return `&padding=${Math.min(MAP_PADDING, room)}`
}

function formatCoord(value: number): string {
  return String(Math.round(value * 1e5) / 1e5)
}

/** Google polyline, precision 5. Two points draw a straight segment. */
function encodePolyline(points: readonly RouteMapPoint[]): string {
  let result = ''
  let previousLat = 0
  let previousLng = 0
  for (const point of points) {
    const lat = Math.round(point.lat * 1e5)
    const lng = Math.round(point.lng * 1e5)
    result += encodeSigned(lat - previousLat)
    result += encodeSigned(lng - previousLng)
    previousLat = lat
    previousLng = lng
  }
  return result
}

function encodeSigned(value: number): string {
  let shifted = value < 0 ? ~(value << 1) : value << 1
  let result = ''
  while (shifted >= 0x20) {
    result += String.fromCharCode((0x20 | (shifted & 0x1f)) + 63)
    shifted >>= 5
  }
  result += String.fromCharCode(shifted + 63)
  return result
}

function pin(color: string, point: RouteMapPoint): string {
  return `pin-s+${color}(${formatCoord(point.lng)},${formatCoord(point.lat)})`
}

export function buildRouteMapUrl({
  pickup,
  destination,
  width,
  height,
  token,
  dark,
}: RouteMapUrlInput): string {
  const widthPx = imageSize(width)
  const heightPx = imageSize(height)
  const style = dark ? 'dark-v11' : 'light-v11'
  const path = `path-${PATH_WIDTH}+${PATH_COLOR}-1(${encodeURIComponent(encodePolyline([pickup, destination]))})`
  const overlay = `${path},${pin(PICKUP_COLOR, pickup)},${pin(DESTINATION_COLOR, destination)}`
  // @2x doubles both sides. Mapbox rejects an image larger than 1280 px, so retina is only safe at 640 or below.
  const scale = widthPx * 2 <= MAX_IMAGE_PX && heightPx * 2 <= MAX_IMAGE_PX ? '@2x' : ''
  return `https://api.mapbox.com/styles/v1/mapbox/${style}/static/${overlay}/auto/${widthPx}x${heightPx}${scale}?access_token=${encodeURIComponent(token)}${paddingQuery(widthPx, heightPx)}`
}
