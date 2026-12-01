const mapboxToken = process.env.EXPO_PUBLIC_MAPBOX_TOKEN?.trim() ?? ''

/** Public Mapbox token. Null when unset, so the route map renders nothing. */
export const mapboxPublicToken: string | null = mapboxToken === '' ? null : mapboxToken
