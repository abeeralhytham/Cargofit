import { t } from '@/lib/i18n'
import {
  combineDateTime,
  formatPickedDate,
  formatPickedTime,
} from '@/lib/carrier-trip-schedule'
import type { PreviewTrip, TripInput } from '@/lib/preview-trips'
import { activeTripTiming, extraDistanceKm } from '@/lib/queries/trips'

type PreviewTripsModule = typeof import('@/lib/preview-trips')

/** 2026-11-24 12:00 Asia/Riyadh */
const FROZEN_NOW = new Date('2026-11-24T09:00:00.000Z')

/** Fresh trips + vehicles stores for every test. */
function loadPreviewTrips(): PreviewTripsModule {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/preview-trips') as PreviewTripsModule
}

function validInput(overrides: Partial<TripInput> = {}): TripInput {
  return {
    vehicleId: 'vh-1001',
    originCity: 'Riyadh',
    destinationCity: 'Dammam',
    departureAt: '2026-11-25 08:00',
    arrivalAt: '2026-11-25 18:00',
    availableWeightKg: '1800',
    availableVolumeM3: '12',
    matchingRadiusKm: '100',
    ...overrides,
  }
}

function sampleTrip(overrides: Partial<PreviewTrip> = {}): PreviewTrip {
  return {
    id: 'tr-test',
    vehicleId: 'vh-1001',
    originCity: 'Riyadh',
    destinationCity: 'Jeddah',
    departureAt: '2026-11-25T08:00:00.000Z',
    arrivalAt: '2026-11-25T18:00:00.000Z',
    availableWeightKg: 1800,
    availableVolumeM3: 12,
    matchingRadiusKm: 100,
    status: 'active',
    ...overrides,
  }
}

describe('Trips', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: FROZEN_NOW })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  describe('parsePositive (preview-trips)', () => {
    it('UT-M46: accepts positive numbers and rejects empty, zero, negative, and non-numeric values', () => {
      const { parsePositive } = loadPreviewTrips()

      expect(parsePositive('12')).toBe(12)
      expect(parsePositive(' 12.5 ')).toBe(12.5)
      expect(parsePositive('0.1')).toBe(0.1)
      expect(parsePositive('1e2')).toBe(100)
      expect(parsePositive('40,5')).toBe(40.5)
      expect(parsePositive('١٫٥')).toBe(1.5)
      expect(parsePositive('١٢')).toBe(12)

      expect(parsePositive('')).toBeNull()
      expect(parsePositive('1,500,000')).toBeNull()
      expect(parsePositive('   ')).toBeNull()
      expect(parsePositive('0')).toBeNull()
      expect(parsePositive('0.0')).toBeNull()
      expect(parsePositive('-1')).toBeNull()
      expect(parsePositive('abc')).toBeNull()
      expect(parsePositive('Infinity')).toBeNull()
    })
  })

  describe('parseDateTime (preview-trips)', () => {
    it('UT-M47: parses space/T formats, defaults Riyadh offset, and rejects blank or invalid values', () => {
      const { parseDateTime } = loadPreviewTrips()

      expect(parseDateTime('')).toBeNull()
      expect(parseDateTime('   ')).toBeNull()
      expect(parseDateTime('not-a-date')).toBeNull()

      const spaced = parseDateTime('2026-11-25 08:00')
      expect(spaced).not.toBeNull()
      expect(spaced!.toISOString()).toBe('2026-11-25T05:00:00.000Z')

      const withT = parseDateTime('2026-11-25T09:30')
      expect(withT).not.toBeNull()
      expect(withT!.toISOString()).toBe('2026-11-25T06:30:00.000Z')

      const explicit = parseDateTime('2026-11-25T08:00:00+03:00')
      expect(explicit).not.toBeNull()
      expect(explicit!.toISOString()).toBe('2026-11-25T05:00:00.000Z')

      const utc = parseDateTime('2026-11-25T05:00:00Z')
      expect(utc).not.toBeNull()
      expect(utc!.toISOString()).toBe('2026-11-25T05:00:00.000Z')
    })
  })

  describe('validateTripInput', () => {
    it('UT-M48: accepts a complete valid trip including trimmed cities and decimal capacity', () => {
      const { validateTripInput } = loadPreviewTrips()

      expect(validateTripInput(validInput())).toEqual({})
      expect(
        validateTripInput(
          validInput({
            originCity: '  Riyadh  ',
            destinationCity: '  Jeddah  ',
            departureAt: '2026-11-24 12:00',
            arrivalAt: '2026-11-24 20:00',
            availableWeightKg: '3500',
            availableVolumeM3: '19.404',
            matchingRadiusKm: '0.5',
          }),
        ),
      ).toEqual({})
    })

    it('UT-M49: rejects missing vehicle, blank cities, and same origin/destination ignoring case', () => {
      const { validateTripInput } = loadPreviewTrips()

      expect(validateTripInput(validInput({ vehicleId: '' })).vehicleId).toBe(
        t('carrier.tripChooseVehicle'),
      )
      expect(validateTripInput(validInput({ vehicleId: 'vh-missing' })).vehicleId).toBe(
        t('carrier.tripChooseVehicle'),
      )

      expect(validateTripInput(validInput({ originCity: '' })).originCity).toBe(
        t('carrier.tripChooseOrigin'),
      )
      expect(validateTripInput(validInput({ originCity: '   ' })).originCity).toBe(
        t('carrier.tripChooseOrigin'),
      )
      expect(validateTripInput(validInput({ destinationCity: '' })).destinationCity).toBe(
        t('carrier.tripChooseDestination'),
      )
      expect(
        validateTripInput(validInput({ originCity: 'Riyadh', destinationCity: 'riyadh' }))
          .destinationCity,
      ).toBe(t('carrier.tripDifferentCities'))
      expect(
        validateTripInput(validInput({ originCity: '  Jeddah ', destinationCity: 'Jeddah' }))
          .destinationCity,
      ).toBe(t('carrier.tripDifferentCities'))
    })

    it('UT-M50: rejects bad date formats, past departures, and arrival before departure', () => {
      const { validateTripInput } = loadPreviewTrips()

      expect(validateTripInput(validInput({ departureAt: '' })).departureAt).toBe(
        t('carrier.tripDepartureFormat'),
      )
      expect(validateTripInput(validInput({ departureAt: 'yesterday' })).departureAt).toBe(
        t('carrier.tripDepartureFormat'),
      )
      // Frozen "today" in Riyadh is 2026-11-24 — 23rd is past
      expect(validateTripInput(validInput({ departureAt: '2026-11-23 08:00' })).departureAt).toBe(
        t('carrier.tripDeparturePast'),
      )

      expect(validateTripInput(validInput({ arrivalAt: '' })).arrivalAt).toBe(
        t('carrier.tripArrivalFormat'),
      )
      expect(
        validateTripInput(
          validInput({
            departureAt: '2026-11-25 18:00',
            arrivalAt: '2026-11-25 08:00',
          }),
        ).arrivalAt,
      ).toBe(t('carrier.tripArrivalBeforeDeparture'))
    })

    it('UT-M51: rejects invalid capacity/radius and values that exceed the selected vehicle limits', () => {
      const { validateTripInput } = loadPreviewTrips()

      expect(validateTripInput(validInput({ availableWeightKg: '0' })).availableWeightKg).toBe(
        t('carrier.tripWeightInvalid'),
      )
      expect(validateTripInput(validInput({ availableWeightKg: '-10' })).availableWeightKg).toBe(
        t('carrier.tripWeightInvalid'),
      )
      // Seed vh-1001 maxPayloadKg = 3500
      expect(validateTripInput(validInput({ availableWeightKg: '3500.1' })).availableWeightKg).toBe(
        t('carrier.tripWeightExceeds', { max: 3500 }),
      )

      expect(validateTripInput(validInput({ availableVolumeM3: '' })).availableVolumeM3).toBe(
        t('carrier.tripVolumeInvalid'),
      )
      // Seed cargo volume toFixed(3) = 19.404
      expect(validateTripInput(validInput({ availableVolumeM3: '19.405' })).availableVolumeM3).toBe(
        t('carrier.tripVolumeExceeds', { max: 19.404 }),
      )

      expect(validateTripInput(validInput({ matchingRadiusKm: '0' })).matchingRadiusKm).toBe(
        t('carrier.tripRadiusInvalid'),
      )
      expect(validateTripInput(validInput({ matchingRadiusKm: 'abc' })).matchingRadiusKm).toBe(
        t('carrier.tripRadiusInvalid'),
      )

      const outsidePreview = {
        maxPayloadKg: 1000,
        cargoLengthCm: 100,
        cargoWidthCm: 100,
        cargoHeightCm: 100,
      }
      expect(
        validateTripInput(
          validInput({ vehicleId: 'real-vehicle', availableWeightKg: '1000.1' }),
          ['real-vehicle'],
          outsidePreview,
        ).availableWeightKg,
      ).toBe(t('carrier.tripWeightExceeds', { max: 1000 }))
      expect(
        validateTripInput(
          validInput({ vehicleId: 'real-vehicle', availableVolumeM3: '2' }),
          ['real-vehicle'],
          outsidePreview,
        ).availableVolumeM3,
      ).toBe(t('carrier.tripVolumeExceeds', { max: 1 }))
    })
  })

  describe('createPreviewTrip', () => {
    it('UT-M52: creates an active trip with trimmed fields, ISO datetimes, and newest-first order', () => {
      const { createPreviewTrip, getPreviewTrip, listPreviewTrips } = loadPreviewTrips()

      const created = createPreviewTrip(
        validInput({
          originCity: '  Riyadh  ',
          destinationCity: '  Madinah  ',
          departureAt: '2026-11-26 09:00',
          arrivalAt: '2026-11-26 17:30',
          availableWeightKg: '1200',
          availableVolumeM3: '8.5',
          matchingRadiusKm: '75',
        }),
      )

      expect(created.id).toBe(`tr-${FROZEN_NOW.getTime()}`)
      expect(created.status).toBe('active')
      expect(created.vehicleId).toBe('vh-1001')
      expect(created.originCity).toBe('Riyadh')
      expect(created.destinationCity).toBe('Madinah')
      expect(created.departureAt).toBe('2026-11-26T06:00:00.000Z')
      expect(created.arrivalAt).toBe('2026-11-26T14:30:00.000Z')
      expect(created.availableWeightKg).toBe(1200)
      expect(created.availableVolumeM3).toBe(8.5)
      expect(created.matchingRadiusKm).toBe(75)

      expect(listPreviewTrips()[0]?.id).toBe(created.id)
      expect(getPreviewTrip(created.id)?.originCity).toBe('Riyadh')
      created.originCity = 'CHANGED'
      expect(getPreviewTrip(created.id)?.originCity).toBe('Riyadh')
    })

    it('UT-M53: throws invalid for incomplete cities, past departure, and over-capacity values', () => {
      const { createPreviewTrip } = loadPreviewTrips()

      expect(() => createPreviewTrip(validInput({ vehicleId: '' }))).toThrow('invalid')
      expect(() => createPreviewTrip(validInput({ destinationCity: 'Riyadh' }))).toThrow('invalid')
      expect(() => createPreviewTrip(validInput({ departureAt: '2026-11-20 08:00' }))).toThrow(
        'invalid',
      )
      expect(() => createPreviewTrip(validInput({ availableWeightKg: '99999' }))).toThrow('invalid')
      expect(() => createPreviewTrip(validInput({ availableVolumeM3: '50' }))).toThrow('invalid')
      expect(() => createPreviewTrip(validInput({ matchingRadiusKm: '0' }))).toThrow('invalid')
    })
  })

  describe('completePreviewTrip / cancelPreviewTrip', () => {
    it('UT-M54: completes or cancels an active trip and rejects missing or already-closed trips', () => {
      const { cancelPreviewTrip, completePreviewTrip, createPreviewTrip, getPreviewTrip } =
        loadPreviewTrips()

      const toComplete = createPreviewTrip(validInput({ destinationCity: 'Jeddah' }))
      const completed = completePreviewTrip(toComplete.id)
      expect(completed.status).toBe('completed')
      expect(getPreviewTrip(toComplete.id)?.status).toBe('completed')
      expect(() => completePreviewTrip(toComplete.id)).toThrow('closed')
      expect(() => cancelPreviewTrip(toComplete.id)).toThrow('closed')

      // Fresh module so Date.now id does not collide under frozen time
      const {
        cancelPreviewTrip: cancelAgain,
        createPreviewTrip: createAgain,
        getPreviewTrip: getAgain,
      } = loadPreviewTrips()
      const toCancel = createAgain(validInput({ destinationCity: 'Khobar' }))
      const cancelled = cancelAgain(toCancel.id)
      expect(cancelled.status).toBe('cancelled')
      expect(getAgain(toCancel.id)?.status).toBe('cancelled')
      expect(() => cancelAgain(toCancel.id)).toThrow('closed')
      expect(() => completePreviewTrip('tr-missing')).toThrow('not_found')
    })
  })

  describe('tripDisplayStatus', () => {
    it('UT-M55: maps store status and departure timing to upcoming, active, completed, or cancelled', () => {
      const { tripDisplayStatus } = loadPreviewTrips()
      const now = FROZEN_NOW

      expect(tripDisplayStatus(sampleTrip({ status: 'completed' }), now)).toBe('completed')
      expect(tripDisplayStatus(sampleTrip({ status: 'cancelled' }), now)).toBe('cancelled')

      expect(
        tripDisplayStatus(
          sampleTrip({
            status: 'active',
            departureAt: '2026-11-25T08:00:00.000Z',
          }),
          now,
        ),
      ).toBe('upcoming')

      expect(
        tripDisplayStatus(
          sampleTrip({
            status: 'active',
            departureAt: '2026-11-20T08:00:00+03:00',
          }),
          now,
        ),
      ).toBe('active')

      // Departure exactly now is not future → active
      expect(
        tripDisplayStatus(
          sampleTrip({
            status: 'active',
            departureAt: now.toISOString(),
          }),
          now,
        ),
      ).toBe('active')
    })
  })

  describe('activeTripTiming / extraDistanceKm', () => {
    it('UT-M56: classifies active timing from departure and sums pickup plus destination deadhead km', () => {
      const now = FROZEN_NOW

      expect(activeTripTiming('2026-11-25T08:00:00.000Z', now)).toBe('upcoming')
      expect(activeTripTiming('2026-11-20T05:00:00.000Z', now)).toBe('active')
      expect(activeTripTiming(now.toISOString(), now)).toBe('active')
      expect(activeTripTiming('not-a-date', now)).toBe('active')

      expect(
        extraDistanceKm({
          pickupDeadheadKm: 12.5,
          destinationDeadheadKm: 7.5,
        }),
      ).toBe(20)
      expect(
        extraDistanceKm({
          pickupDeadheadKm: 0,
          destinationDeadheadKm: 0,
        }),
      ).toBe(0)
      expect(
        extraDistanceKm({
          pickupDeadheadKm: 3,
          destinationDeadheadKm: -1,
        }),
      ).toBe(2)
    })
  })

  describe('combineDateTime / formatPickedDate / formatPickedTime', () => {
    it('UT-M57: builds schedule strings and formats picked values in Asia/Riyadh', () => {
      expect(combineDateTime('', '08:00')).toBe('')
      expect(combineDateTime('2026-11-25', '')).toBe('')
      expect(combineDateTime('  ', ' 09:00 ')).toBe('')
      expect(combineDateTime('2026-11-25', '08:00')).toBe('2026-11-25 08:00')
      expect(combineDateTime(' 2026-12-01 ', ' 17:30 ')).toBe('2026-12-01 17:30')

      // 2026-11-25 05:00 UTC = 08:00 Riyadh
      const morning = new Date('2026-11-25T05:00:00.000Z')
      expect(formatPickedDate(morning)).toBe('2026-11-25')
      expect(formatPickedTime(morning)).toBe('08:00')

      // Just before midnight Riyadh: 2026-11-24 20:59 UTC = 23:59 Riyadh on the 24th
      const late = new Date('2026-11-24T20:59:00.000Z')
      expect(formatPickedDate(late)).toBe('2026-11-24')
      expect(formatPickedTime(late)).toBe('23:59')

      // Crossing into next Riyadh day: 2026-11-24 21:00 UTC = 00:00 on the 25th
      const midnight = new Date('2026-11-24T21:00:00.000Z')
      expect(formatPickedDate(midnight)).toBe('2026-11-25')
      expect(formatPickedTime(midnight)).toBe('00:00')
    })
  })
})
