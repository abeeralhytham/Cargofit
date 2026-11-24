import type { PreviewTrip } from '@/lib/preview-trips'
import type { ShipmentPackage } from '@/lib/queries/packages'

type PreviewCompatibleModule = typeof import('@/lib/preview-compatible')

/** 2026-11-24 12:00 Asia/Riyadh — keeps date helpers deterministic. */
const FROZEN_NOW = new Date('2026-11-24T09:00:00.000Z')

/** Fresh compatible + trips + vehicles stores for every test. */
function loadCompatible(): PreviewCompatibleModule {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/preview-compatible') as PreviewCompatibleModule
}

function seedTrip(overrides: Partial<PreviewTrip> = {}): PreviewTrip {
  return {
    id: 'tr-2001',
    vehicleId: 'vh-1001',
    originCity: 'Riyadh',
    destinationCity: 'Jeddah',
    departureAt: '2026-11-20T08:00:00+03:00',
    arrivalAt: '2026-11-20T18:00:00+03:00',
    availableWeightKg: 1800,
    availableVolumeM3: 12,
    matchingRadiusKm: 100,
    status: 'active',
    ...overrides,
  }
}

function pkg(overrides: Partial<ShipmentPackage> = {}): ShipmentPackage {
  return {
    id: 'p1',
    description: 'Cartons',
    lengthCm: 100,
    widthCm: 50,
    heightCm: 40,
    weightKg: 10,
    quantity: 1,
    ...overrides,
  }
}

describe('Matching (preview-compatible)', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: FROZEN_NOW })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  describe('cityKey', () => {
    it('UT-M58: matches exact/embedded city labels, prefers the longest hit, and rejects blank/unknown', () => {
      const { cityKey } = loadCompatible()

      expect(cityKey('Riyadh')).toBe('Riyadh')
      expect(cityKey('  jeddah  ')).toBe('Jeddah')
      expect(cityKey('Al Olaya, Riyadh')).toBe('Riyadh')
      // Longer needle wins when multiple cities could appear in a label
      expect(cityKey('Khamis Mushait')).toBe('Khamis Mushait')

      expect(cityKey('')).toBeNull()
      expect(cityKey('   ')).toBeNull()
      expect(cityKey('Paris')).toBeNull()
    })
  })

  describe('haversineKm', () => {
    it('UT-M59: returns 0 for the same point and a positive distance between Riyadh and Jeddah', () => {
      const { haversineKm } = loadCompatible()
      const riyadh = { lat: 24.7136, lng: 46.6753 }
      const jeddah = { lat: 21.5433, lng: 39.1728 }

      expect(haversineKm(riyadh, riyadh)).toBe(0)
      expect(haversineKm(riyadh, jeddah)).toBeGreaterThan(800)
      expect(haversineKm(riyadh, jeddah)).toBeLessThan(1000)
      expect(haversineKm(riyadh, jeddah)).toBeCloseTo(haversineKm(jeddah, riyadh), 6)
    })
  })

  describe('deadheadKm', () => {
    it('UT-M60: returns 0 for the same city, null for unknown labels, and haversine otherwise', () => {
      const { deadheadKm, haversineKm } = loadCompatible()

      expect(deadheadKm('Riyadh', 'Riyadh')).toBe(0)
      expect(deadheadKm('  Riyadh  ', 'Al Olaya, Riyadh')).toBe(0)
      expect(deadheadKm('Riyadh', 'Atlantis')).toBeNull()
      expect(deadheadKm('Unknown', 'Jeddah')).toBeNull()

      const riyadhJeddah = deadheadKm('Riyadh', 'Jeddah')
      expect(riyadhJeddah).not.toBeNull()
      expect(riyadhJeddah!).toBeCloseTo(
        haversineKm({ lat: 24.7136, lng: 46.6753 }, { lat: 21.5433, lng: 39.1728 }),
        6,
      )

      // Dammam ↔ Riyadh is well outside a 100 km matching radius
      expect(deadheadKm('Riyadh', 'Dammam')).toBeGreaterThan(300)
    })
  })

  describe('riyadhDay', () => {
    it('UT-M61: keeps YYYY-MM-DD values, converts timestamps in Asia/Riyadh, and rejects invalid input', () => {
      const { riyadhDay } = loadCompatible()

      expect(riyadhDay('2026-11-20')).toBe('2026-11-20')
      expect(riyadhDay(' 2026-12-01 ')).toBe('2026-12-01')

      // 2026-11-20 08:00 +03:00 → same calendar day in Riyadh
      expect(riyadhDay('2026-11-20T08:00:00+03:00')).toBe('2026-11-20')
      // 2026-11-24 21:00 UTC = 2026-11-25 00:00 Riyadh
      expect(riyadhDay('2026-11-24T21:00:00.000Z')).toBe('2026-11-25')
      // 2026-11-24 20:59 UTC = still 2026-11-24 in Riyadh
      expect(riyadhDay('2026-11-24T20:59:00.000Z')).toBe('2026-11-24')

      expect(riyadhDay('')).toBeNull()
      expect(riyadhDay('not-a-date')).toBeNull()
    })
  })

  describe('dayDiff', () => {
    it('UT-M62: returns signed whole-day gaps and null when either side cannot be parsed', () => {
      const { dayDiff } = loadCompatible()
      const departure = '2026-11-20T08:00:00+03:00'

      expect(dayDiff('2026-11-20', departure)).toBe(0)
      expect(dayDiff('2026-11-21', departure)).toBe(1)
      expect(dayDiff('2026-11-19', departure)).toBe(-1)
      expect(dayDiff('2026-11-22', departure)).toBe(2)
      expect(dayDiff('2026-11-18', departure)).toBe(-2)
      expect(dayDiff('2026-12-20', departure)).toBe(30)

      expect(dayDiff('', departure)).toBeNull()
      expect(dayDiff('2026-11-20', 'bad')).toBeNull()
    })
  })

  describe('cargoTotals / round3', () => {
    it('UT-M63: aggregates package count/weight/volume and rounds to three decimals', () => {
      const { cargoTotals, round3 } = loadCompatible()

      expect(cargoTotals([])).toEqual({ count: 0, weightKg: 0, volumeM3: 0 })

      // Seed CF-2101 packages: 18×4 + 6×2 = 84 kg; volume 0.384 + 0.045 = 0.429
      const totals = cargoTotals([
        pkg({
          id: 'a',
          lengthCm: 60,
          widthCm: 40,
          heightCm: 40,
          weightKg: 18,
          quantity: 4,
        }),
        pkg({
          id: 'b',
          lengthCm: 30,
          widthCm: 30,
          heightCm: 25,
          weightKg: 6,
          quantity: 2,
        }),
      ])
      expect(totals.count).toBe(6)
      expect(totals.weightKg).toBe(84)
      expect(totals.volumeM3).toBeCloseTo(0.429)

      expect(round3(1.2344)).toBe(1.234)
      expect(round3(1.2345)).toBe(1.235)
      expect(round3(19.404)).toBe(19.404)
      expect(round3(0)).toBe(0)
    })
  })

  describe('matches', () => {
    it('UT-M64: keeps in-radius/in-window/in-capacity loads, excludes the rest, and sorts by detour then id', () => {
      const { matches, deadheadKm, dayDiff } = loadCompatible()
      const rows = matches(seedTrip())
      const ids = rows.map((row) => row.summary.requestId)

      // Fitting seed loads for Riyadh→Jeddah on 2026-11-20 with 100 km / 1800 kg / 12 m³
      expect(ids).toEqual(expect.arrayContaining(['CF-2101', 'CF-2102', 'CF-2103']))
      expect(ids).not.toContain('CF-2191') // Dammam pickup beyond radius
      expect(ids).not.toContain('CF-2192') // preferred pickup outside ±2 days
      expect(ids).not.toContain('CF-2193') // weight exceeds available capacity

      const first = rows[0]
      expect(first).toBeDefined()
      expect(first!.summary.pickupDeadheadKm).toBe(0)
      expect(first!.summary.daysFromDeparture).toBe(
        dayDiff(first!.preferredPickupDate, seedTrip().departureAt),
      )

      // Sorted by total deadhead ascending, then request id
      for (let index = 1; index < rows.length; index += 1) {
        const prev = rows[index - 1]!.summary
        const next = rows[index]!.summary
        const prevDetour = prev.pickupDeadheadKm + prev.destinationDeadheadKm
        const nextDetour = next.pickupDeadheadKm + next.destinationDeadheadKm
        expect(prevDetour).toBeLessThanOrEqual(nextDetour)
        if (prevDetour === nextDetour) {
          expect(prev.requestId.localeCompare(next.requestId)).toBeLessThanOrEqual(0)
        }
      }

      // Tight radius excludes destination Makkah detour on CF-2102
      const tight = matches(seedTrip({ matchingRadiusKm: 10 }))
      expect(tight.map((row) => row.summary.requestId)).not.toContain('CF-2102')
      expect(tight.map((row) => row.summary.requestId)).toEqual(
        expect.arrayContaining(['CF-2101', 'CF-2103']),
      )

      // Tiny capacity excludes every seeded load that previously matched
      expect(matches(seedTrip({ availableWeightKg: 1 })).map((row) => row.summary.requestId)).toEqual(
        [],
      )

      // Unknown trip cities cannot compute deadhead → no matches
      expect(matches(seedTrip({ originCity: 'Nowhere' }))).toEqual([])

      // Jeddah→Makkah deadhead used by CF-2102 must be within the default 100 km radius
      expect(deadheadKm('Jeddah', 'Makkah')).toBeLessThan(100)
    })
  })

  describe('listPreviewCompatibleRequests', () => {
    it('UT-M65: returns active-trip matches and an empty list for missing or closed trips', () => {
      const {
        listPreviewCompatibleRequests,
        // preview-trips is reloaded with this module
      } = loadCompatible()
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const trips = require('@/lib/preview-trips') as typeof import('@/lib/preview-trips')

      const active = listPreviewCompatibleRequests('tr-2001')
      expect(active.length).toBeGreaterThan(0)
      expect(active.every((row) => typeof row.requestId === 'string')).toBe(true)
      expect(active.map((row) => row.requestId)).toEqual(
        expect.arrayContaining(['CF-2101', 'CF-2102', 'CF-2103']),
      )
      expect(active.map((row) => row.requestId)).not.toContain('CF-2193')

      expect(listPreviewCompatibleRequests('tr-missing')).toEqual([])

      trips.completePreviewTrip('tr-2001')
      expect(listPreviewCompatibleRequests('tr-2001')).toEqual([])
    })
  })
})
