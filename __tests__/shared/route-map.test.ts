import { matchCityName, type CityCoordinate } from '@/lib/city-coordinates'
import { buildRouteMapUrl } from '@/lib/mapbox-static'

const RIYADH: CityCoordinate = { nameEn: 'Riyadh', nameAr: 'الرياض', lat: 24.7136, lng: 46.6753 }
const AL_KHARJ: CityCoordinate = { nameEn: 'Al Kharj', nameAr: 'الخرج', lat: 24.1556, lng: 47.312 }
const JEDDAH: CityCoordinate = { nameEn: 'Jeddah', nameAr: 'جدة', lat: 21.5433, lng: 39.1728 }
const CITIES = [RIYADH, AL_KHARJ, JEDDAH]

describe('Route map', () => {
  describe('matchCityName', () => {
    it('UT-M133: matches name_en exactly, including a name that contains a space', () => {
      expect(matchCityName('Riyadh', CITIES)).toEqual(RIYADH)
      expect(matchCityName('Al Kharj', CITIES)).toEqual(AL_KHARJ)
      expect(matchCityName('Jeddah', CITIES)).toEqual(JEDDAH)
    })

    it('UT-M134: ignores surrounding spaces and letter case, and does not collapse spaces inside the name', () => {
      expect(matchCityName('  riyadh  ', CITIES)).toEqual(RIYADH)
      expect(matchCityName('AL KHARJ', CITIES)).toEqual(AL_KHARJ)
      expect(matchCityName('  JeDdAh', CITIES)).toEqual(JEDDAH)

      expect(matchCityName('Al  Kharj', CITIES)).toBeNull()
      expect(matchCityName('Riyadh ', CITIES)?.nameEn).toBe('Riyadh')
    })

    it('UT-M135: when the whole string misses, tries each comma-separated part in order', () => {
      expect(matchCityName('Warehouse 4, Al Kharj', CITIES)).toEqual(AL_KHARJ)
      expect(matchCityName('Unknown district,  jeddah ', CITIES)).toEqual(JEDDAH)
      expect(matchCityName('Al Kharj, Riyadh', CITIES)).toEqual(AL_KHARJ)
      expect(matchCityName('Riyadh, Jeddah', CITIES)).toEqual(RIYADH)
    })

    it('UT-M136: returns null for a blank name, an unknown name, and comma parts that all miss', () => {
      expect(matchCityName('', CITIES)).toBeNull()
      expect(matchCityName('   ', CITIES)).toBeNull()
      expect(matchCityName('Dammam', CITIES)).toBeNull()
      expect(matchCityName('Riyadh Road', CITIES)).toBeNull()
      expect(matchCityName('North depot, South yard', CITIES)).toBeNull()
      expect(matchCityName('Riyadh', [])).toBeNull()
    })
  })

  describe('buildRouteMapUrl', () => {
    const pickup = { lat: RIYADH.lat, lng: RIYADH.lng }
    const destination = { lat: JEDDAH.lat, lng: JEDDAH.lng }

    it('UT-M137: builds a light static image with rounded size, pins, a straight path, and encoded token', () => {
      const url = buildRouteMapUrl({
        pickup,
        destination,
        width: 640.4,
        height: 320.2,
        token: 'pk.test token',
        dark: false,
      })

      expect(url.startsWith('https://api.mapbox.com/styles/v1/mapbox/light-v11/static/')).toBe(true)
      expect(url).toContain('path-3+0F4C81-1(')
      expect(url).toContain('pin-s+102D35(46.6753,24.7136)')
      expect(url).toContain('pin-s+0F4C81(39.1728,21.5433)')
      expect(url).toContain('/auto/640x320@2x?access_token=pk.test%20token&padding=40')
    })

    it('UT-M138: uses the dark style, clamps the image size, and drops padding that cannot fit', () => {
      const dark = buildRouteMapUrl({
        pickup,
        destination,
        width: 100,
        height: 80,
        token: 'pk.dark',
        dark: true,
      })
      expect(dark.startsWith('https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/')).toBe(true)
      expect(dark).toContain('/auto/100x80@2x?access_token=pk.dark&padding=39')

      const clamped = buildRouteMapUrl({
        pickup,
        destination,
        width: 5000,
        height: Number.NaN,
        token: 'pk.clamp',
        dark: false,
      })
      expect(clamped).toContain('/auto/1280x1?access_token=pk.clamp')
      expect(clamped.includes('@2x')).toBe(false)
      expect(clamped.includes('padding=')).toBe(false)
    })

    it('UT-M141: requests @2x only when width and height stay within 1280 px at that scale', () => {
      const retina = buildRouteMapUrl({
        pickup,
        destination,
        width: 640,
        height: 320,
        token: 'pk.retina',
        dark: false,
      })
      expect(retina).toContain('/auto/640x320@2x?access_token=pk.retina&padding=40')

      const wide = buildRouteMapUrl({
        pickup,
        destination,
        width: 641,
        height: 320,
        token: 'pk.wide',
        dark: false,
      })
      expect(wide).toContain('/auto/641x320?access_token=pk.wide&padding=40')
      expect(wide.includes('@2x')).toBe(false)

      const tall = buildRouteMapUrl({
        pickup,
        destination,
        width: 400,
        height: 641,
        token: 'pk.tall',
        dark: false,
      })
      expect(tall).toContain('/auto/400x641?access_token=pk.tall&padding=40')
      expect(tall.includes('@2x')).toBe(false)
    })
  })
})
