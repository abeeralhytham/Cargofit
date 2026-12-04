import {
  defaultPickup,
  fromPickerDate,
  groupPrice as submitGroupPrice,
  parsePrice as submitParsePrice,
  riyadhInputToDate as submitRiyadhInputToDate,
  toPickerValue,
} from '@/components/carrier/submit-offer-fields'
import {
  groupPrice as detailsGroupPrice,
  parsePrice as detailsParsePrice,
  riyadhInputToDate as detailsRiyadhInputToDate,
  toRiyadhInput,
} from '@/components/carrier/offer-details-fields'
import {
  asNumber,
  formatDate,
  formatDateTime,
  formatDimensions,
  formatDistanceKm,
  formatSAR,
  formatVolume,
  formatWeight,
  toDateTimeInputValue,
} from '@/lib/format'
import { setAppLocaleSync } from '@/lib/i18n'

/** 2026-11-24 12:00 Asia/Riyadh. */
const NOON = new Date('2026-11-24T09:00:00.000Z')
/** 2026-11-24 23:59 Asia/Riyadh. */
const LATE = new Date('2026-11-24T20:59:00.000Z')
/** 2026-11-25 00:00 Asia/Riyadh. */
const MIDNIGHT = new Date('2026-11-24T21:00:00.000Z')

const SAR_EN_ZERO = 'SAR\u00A00.00'
const SAR_EN_AMOUNT = 'SAR\u00A01,250.50'
const SAR_EN_NEGATIVE = '-SAR\u00A01.20'
const SAR_AR_ZERO = '\u200F\u0660\u066B\u0660\u0660\u00A0\u0631.\u0633.\u200F'
const SAR_AR_AMOUNT = '\u200F\u0661\u066C\u0662\u0665\u0660\u066B\u0665\u0660\u00A0\u0631.\u0633.\u200F'
const SAR_AR_NEGATIVE = '\u061C-\u200F\u0661\u066B\u0662\u0660\u00A0\u0631.\u0633.\u200F'

function withHour24<T>(run: () => T): T {
  const original = Intl.DateTimeFormat.prototype.formatToParts
  Intl.DateTimeFormat.prototype.formatToParts = function formatToParts() {
    return [
      { type: 'year', value: '2026' },
      { type: 'month', value: '11' },
      { type: 'day', value: '25' },
      { type: 'hour', value: '24' },
      { type: 'minute', value: '00' },
    ]
  }
  try {
    return run()
  } finally {
    Intl.DateTimeFormat.prototype.formatToParts = original
  }
}

describe('Formatting and Conversion', () => {
  beforeEach(() => {
    setAppLocaleSync('en')
  })

  afterEach(() => {
    setAppLocaleSync('en')
  })

  describe('asNumber', () => {
    it('UT-M117: keeps finite numbers, coerces numeric text, and rejects values that are not finite', () => {
      expect(asNumber(0)).toBe(0)
      expect(asNumber(-1.5)).toBe(-1.5)
      expect(asNumber('12.50')).toBe(12.5)
      expect(asNumber(' 18 ')).toBe(18)
      expect(asNumber('1e2')).toBe(100)
      expect(asNumber('')).toBe(0)
      expect(asNumber('   ')).toBe(0)

      expect(asNumber('abc')).toBeNull()
      expect(asNumber('12px')).toBeNull()
      expect(asNumber(Number.NaN)).toBeNull()
      expect(asNumber(Number.POSITIVE_INFINITY)).toBeNull()
      expect(asNumber('Infinity')).toBeNull()
    })
  })

  describe('formatDate', () => {
    it('UT-M118: formats a Riyadh calendar day in English and Arabic, and returns invalid input unchanged', () => {
      expect(formatDate(NOON)).toBe('24 Nov 2026')
      expect(formatDate('2026-11-24T09:00:00.000Z')).toBe('24 Nov 2026')
      expect(formatDate(MIDNIGHT)).toBe('25 Nov 2026')
      expect(formatDate('not-a-date')).toBe('not-a-date')
      expect(formatDate(new Date(Number.NaN))).toBe('Invalid Date')

      setAppLocaleSync('ar')
      expect(formatDate(NOON)).toBe('٢٤ نوفمبر ٢٠٢٦')
      expect(formatDate(MIDNIGHT)).toBe('٢٥ نوفمبر ٢٠٢٦')
    })
  })

  describe('formatDateTime', () => {
    it('UT-M119: adds the Riyadh time, crosses midnight, and returns invalid input unchanged', () => {
      expect(formatDateTime(NOON)).toBe('24 Nov 2026, 12:00')
      expect(formatDateTime(LATE)).toBe('24 Nov 2026, 23:59')
      expect(formatDateTime(MIDNIGHT)).toBe('25 Nov 2026, 00:00')
      expect(formatDateTime('')).toBe('')
      expect(formatDateTime('not-a-date')).toBe('not-a-date')

      setAppLocaleSync('ar')
      expect(formatDateTime(NOON)).toBe('٢٤ نوفمبر ٢٠٢٦، ١٢:٠٠ م')
    })
  })

  describe('toDateTimeInputValue', () => {
    it('UT-M120: writes a Riyadh wall clock as YYYY-MM-DD HH:mm and returns blank for an invalid date', () => {
      expect(toDateTimeInputValue(NOON)).toBe('2026-11-24 12:00')
      expect(toDateTimeInputValue('2026-11-24T20:59:00.000Z')).toBe('2026-11-24 23:59')
      expect(toDateTimeInputValue(MIDNIGHT)).toBe('2026-11-25 00:00')
      expect(toDateTimeInputValue('not-a-date')).toBe('')
      expect(toDateTimeInputValue(new Date(Number.NaN))).toBe('')
    })
  })

  describe('formatSAR', () => {
    it('UT-M121: formats zero, decimals, and negatives as SAR, and leaves non-numeric text unchanged', () => {
      expect(formatSAR(0)).toBe(SAR_EN_ZERO)
      expect(formatSAR('1250.5')).toBe(SAR_EN_AMOUNT)
      expect(formatSAR(-1.2)).toBe(SAR_EN_NEGATIVE)
      expect(formatSAR('')).toBe(SAR_EN_ZERO)
      expect(formatSAR('abc')).toBe('abc')
      expect(formatSAR(Number.POSITIVE_INFINITY)).toBe('Infinity')

      setAppLocaleSync('ar')
      expect(formatSAR(0)).toBe(SAR_AR_ZERO)
      expect(formatSAR(1250.5)).toBe(SAR_AR_AMOUNT)
      expect(formatSAR(-1.2)).toBe(SAR_AR_NEGATIVE)
    })
  })

  describe('formatDimensions', () => {
    it('UT-M122: prints three numeric sides, and keeps the raw text when any side is not numeric', () => {
      expect(formatDimensions(60, '40.0', 40)).toBe('60 × 40 × 40 cm')
      expect(formatDimensions(0, 0, 0)).toBe('0 × 0 × 0 cm')
      expect(formatDimensions('10', 'x', '5')).toBe('10 × x × 5 cm')

      setAppLocaleSync('ar')
      expect(formatDimensions(60, 40, 40)).toBe('60 × 40 × 40 سم')
    })
  })

  describe('formatWeight', () => {
    it('UT-M123: prints a finite weight with its unit, including zero and a blank that coerces to zero', () => {
      expect(formatWeight(18)).toBe('18 kg')
      expect(formatWeight(' 18.5 ')).toBe('18.5 kg')
      expect(formatWeight(0)).toBe('0 kg')
      expect(formatWeight('')).toBe('0 kg')
      expect(formatWeight('heavy')).toBe('heavy kg')

      setAppLocaleSync('ar')
      expect(formatWeight(18)).toBe('18 كجم')
    })
  })

  describe('formatVolume', () => {
    it('UT-M124: prints a finite volume without rounding, and keeps non-numeric text', () => {
      expect(formatVolume(1.234)).toBe('1.234 m³')
      expect(formatVolume('0')).toBe('0 m³')
      expect(formatVolume('')).toBe('0 m³')
      expect(formatVolume('n/a')).toBe('n/a m³')

      setAppLocaleSync('ar')
      expect(formatVolume(1.234)).toBe('1.234 م³')
    })
  })

  describe('formatDistanceKm', () => {
    it('UT-M125: rounds distance to a whole kilometre and keeps non-numeric text', () => {
      expect(formatDistanceKm(0)).toBe('0 km')
      expect(formatDistanceKm(1.49)).toBe('1 km')
      expect(formatDistanceKm(1.5)).toBe('2 km')
      expect(formatDistanceKm(-1.5)).toBe('-1 km')
      expect(formatDistanceKm('12.6')).toBe('13 km')
      expect(formatDistanceKm('')).toBe('0 km')
      expect(formatDistanceKm('far')).toBe('far km')

      setAppLocaleSync('ar')
      expect(formatDistanceKm(1.5)).toBe('2 كم')
    })
  })

  describe('parsePrice', () => {
    it('UT-M126: accepts a positive amount with up to two decimals, and rejects zero or malformed text', () => {
      for (const parsePrice of [submitParsePrice, detailsParsePrice]) {
        expect(parsePrice('  12  ')).toBe(12)
        expect(parsePrice('00.10')).toBe(0.1)
        expect(parsePrice('1.2')).toBe(1.2)

        expect(parsePrice('0')).toBeNull()
        expect(parsePrice('0.00')).toBeNull()
        expect(parsePrice('')).toBeNull()
        expect(parsePrice('   ')).toBeNull()
        expect(parsePrice('-1')).toBeNull()
        expect(parsePrice('1.')).toBeNull()
        expect(parsePrice('.50')).toBeNull()
        expect(parsePrice('1.234')).toBeNull()
        expect(parsePrice('1e2')).toBeNull()
        expect(parsePrice('abc')).toBeNull()
      }

      expect(detailsParsePrice('1,250.50')).toBe(1250.5)
      expect(submitParsePrice('1,250.50')).toBeNull()
      expect(submitParsePrice('150,50')).toBe(150.5)
      expect(submitParsePrice('150،50')).toBe(150.5)
      expect(submitParsePrice('١٥٠٫٥٠')).toBe(150.5)
      expect(submitParsePrice('1,500,000')).toBeNull()
    })
  })

  describe('groupPrice', () => {
    it('UT-M127: groups thousands on offer details, and keeps every separator on submit', () => {
      for (const groupPrice of [submitGroupPrice, detailsGroupPrice]) {
        expect(groupPrice('00012')).toBe('12')
        expect(groupPrice('000')).toBe('0')
        expect(groupPrice('.5')).toBe('0.5')
        expect(groupPrice('.')).toBe('0.')
        expect(groupPrice('abc')).toBe('')
        expect(groupPrice('')).toBe('')
      }

      expect(detailsGroupPrice('1250')).toBe('1,250')
      expect(detailsGroupPrice('1,250.5')).toBe('1,250.5')
      expect(detailsGroupPrice('1250.567')).toBe('1,250.56')
      expect(detailsGroupPrice('1000000')).toBe('1,000,000')
      expect(detailsGroupPrice('12.3.45')).toBe('12.34')

      expect(submitGroupPrice('1250')).toBe('1250')
      expect(submitGroupPrice('1250.567')).toBe('1250.56')
      expect(submitGroupPrice('1000000')).toBe('1000000')
      expect(submitGroupPrice('150,50')).toBe('150.50')
      expect(submitGroupPrice('150،50')).toBe('150.50')
      expect(submitGroupPrice('١٥٠٫٥٠')).toBe('150.50')
      expect(submitGroupPrice('1,500,000')).toBe('1.500.000')
      expect(submitGroupPrice('1,250.5')).toBe('1.250.5')
      expect(submitGroupPrice('12.3.45')).toBe('12.3.45')
    })
  })

  describe('riyadhInputToDate', () => {
    it('UT-M128: reads a Riyadh datetime-local value in both offer copies, and rejects any other shape', () => {
      for (const riyadhInputToDate of [submitRiyadhInputToDate, detailsRiyadhInputToDate]) {
        expect(riyadhInputToDate('2026-11-24T10:00')?.toISOString()).toBe('2026-11-24T07:00:00.000Z')
        expect(riyadhInputToDate('2026-11-24T00:00')?.toISOString()).toBe('2026-11-23T21:00:00.000Z')
        expect(riyadhInputToDate('2026-02-31T10:00')?.toISOString()).toBe('2026-03-03T07:00:00.000Z')

        expect(riyadhInputToDate('2026-13-01T10:00')).toBeNull()
        expect(riyadhInputToDate('2026-11-24 10:00')).toBeNull()
        expect(riyadhInputToDate('2026-11-24T10:00:00')).toBeNull()
        expect(riyadhInputToDate(' 2026-11-24T10:00')).toBeNull()
        expect(riyadhInputToDate('')).toBeNull()
      }
    })
  })

  describe('defaultPickup', () => {
    it('UT-M129: uses 10:00 on a leading calendar day and returns blank when those ten characters are not a date', () => {
      expect(defaultPickup('2026-11-24')).toBe('2026-11-24T10:00')
      expect(defaultPickup('  2026-11-24T18:30:00Z')).toBe('2026-11-24T10:00')
      expect(defaultPickup('2026-11-24 extra')).toBe('2026-11-24T10:00')

      expect(defaultPickup('')).toBe('')
      expect(defaultPickup('   ')).toBe('')
      expect(defaultPickup('2026-1-01')).toBe('')
      expect(defaultPickup('24/11/2026')).toBe('')
    })
  })

  describe('toPickerValue', () => {
    beforeEach(() => {
      jest.useFakeTimers({ now: NOON })
    })

    afterEach(() => {
      jest.useRealTimers()
    })

    it('UT-M130: uses the parsed Riyadh input, and the frozen current time when the input is not a datetime-local value', () => {
      expect(toPickerValue('2026-11-24T10:00').toISOString()).toBe('2026-11-24T07:00:00.000Z')
      expect(toPickerValue('').toISOString()).toBe(NOON.toISOString())
      expect(toPickerValue('2026-11-24 10:00').toISOString()).toBe(NOON.toISOString())
    })
  })

  describe('fromPickerDate', () => {
    it('UT-M131: writes the Riyadh wall clock with a T separator, and throws when the date is invalid', () => {
      expect(fromPickerDate(NOON)).toBe('2026-11-24T12:00')
      expect(fromPickerDate(LATE)).toBe('2026-11-24T23:59')
      expect(fromPickerDate(MIDNIGHT)).toBe('2026-11-25T00:00')
      expect(() => fromPickerDate(new Date(Number.NaN))).toThrow(RangeError)
    })
  })

  describe('toRiyadhInput', () => {
    it('UT-M132: converts an absolute timestamp to a Riyadh input, returns blank when invalid, and rewrites hour 24', () => {
      expect(toRiyadhInput(NOON.toISOString())).toBe('2026-11-24T12:00')
      expect(toRiyadhInput(LATE.toISOString())).toBe('2026-11-24T23:59')
      expect(toRiyadhInput(MIDNIGHT.toISOString())).toBe('2026-11-25T00:00')
      expect(toRiyadhInput('not-a-date')).toBe('')
      expect(toRiyadhInput('')).toBe('')

      withHour24(() => {
        expect(fromPickerDate(MIDNIGHT)).toBe('2026-11-25T00:00')
        expect(toRiyadhInput(MIDNIGHT.toISOString())).toBe('2026-11-25T00:00')
        expect(toDateTimeInputValue(MIDNIGHT)).toBe('2026-11-25 24:00')
      })
    })
  })
})
