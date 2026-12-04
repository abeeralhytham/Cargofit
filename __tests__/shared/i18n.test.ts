import {
  departureOffsetText,
  getIntlLocale,
  getTextDirection,
  isRTLLocale,
  requestErrorText,
  setAppLocaleSync,
  t,
} from '@/lib/i18n'

const REQUEST_ERRORS = [
  ['missing', 'Enter the pickup and destination city and address.', 'يرجى إدخال عنوان ومدينة الاستلام، وعنوان ومدينة التسليم.'],
  ['same_address', 'Pickup and destination must be different.', 'يجب أن يختلف موقع الاستلام عن موقع التسليم.'],
  ['invalid_date', 'Use a pickup date of today or later, as YYYY-MM-DD.', 'اختر موعد استلام اليوم أو بعده بصيغة YYYY-MM-DD.'],
  ['edit_only_open', 'Only an open request can be edited.', 'يمكن تعديل الطلب وهو في حالة «مفتوح» فقط.'],
  ['reopen_only_offered', 'Only an offered request can be reopened.', 'يمكن إعادة فتح الطلب وهو في حالة «لديه عروض» فقط.'],
  ['cancel_closed', 'This shipment can no longer be cancelled. Pickup has already started.', 'لا يمكن إلغاء هذه الشحنة؛ بدأ الاستلام بالفعل.'],
  ['not_found', 'Request not found.', 'الطلب غير موجود.'],
  ['package_description', 'Enter a description of this package.', 'يرجى إدخال وصف للطرد.'],
  ['package_size', 'Enter a length, width, and height greater than 0.', 'أدخل الطول والعرض والارتفاع بقيم أكبر من صفر.'],
  ['package_weight', 'Enter a weight greater than 0.', 'أدخل قيمة للوزن أكبر من صفر.'],
  ['package_quantity', 'Enter a whole number of 1 or more.', 'أدخل كمية صحيحة لا تقل عن 1.'],
  ['packages_required', 'Add at least one package before you post.', 'أضف طردًا واحدًا على الأقل قبل نشر الطلب.'],
  [
    'create_unconfirmed',
    'The request may have been saved, but its number did not come back. Check My Requests before you post again.',
    'ربما تم حفظ الطلب، لكن رقم الطلب لم يظهر. راجع «طلباتي» قبل إنشاء طلب جديد.',
  ],
] as const

describe('Localization', () => {
  beforeEach(() => {
    setAppLocaleSync('en')
  })

  afterEach(() => {
    setAppLocaleSync('en')
  })

  describe('isRTLLocale', () => {
    it('UT-M110: treats Arabic as RTL, English as LTR, and an explicit locale over the current one', () => {
      expect(isRTLLocale('ar')).toBe(true)
      expect(isRTLLocale('en')).toBe(false)
      expect(isRTLLocale()).toBe(false)

      setAppLocaleSync('ar')
      expect(isRTLLocale()).toBe(true)
      expect(isRTLLocale('en')).toBe(false)
    })
  })

  describe('getTextDirection', () => {
    it('UT-M111: returns rtl for Arabic and ltr for English, including the active locale', () => {
      expect(getTextDirection('ar')).toBe('rtl')
      expect(getTextDirection('en')).toBe('ltr')
      expect(getTextDirection()).toBe('ltr')

      setAppLocaleSync('ar')
      expect(getTextDirection()).toBe('rtl')
      expect(getTextDirection('en')).toBe('ltr')
    })
  })

  describe('getIntlLocale', () => {
    it('UT-M112: maps Arabic to ar-SA and English to en-GB, including the active locale', () => {
      expect(getIntlLocale('ar')).toBe('ar-SA')
      expect(getIntlLocale('en')).toBe('en-GB')
      expect(getIntlLocale()).toBe('en-GB')

      setAppLocaleSync('ar')
      expect(getIntlLocale()).toBe('ar-SA')
      expect(getIntlLocale('en')).toBe('en-GB')
    })
  })

  describe('t', () => {
    it('UT-M113: translates a plain key and an interpolated key in English and Arabic', () => {
      expect(t('common.dayOne')).toBe('day')
      expect(t('carrier.tripWeightExceeds', { max: 12 })).toBe('Weight cannot exceed 12 kg.')
      expect(t('common.dayOne', { defaultValue: 'Nope' })).toBe('day')

      setAppLocaleSync('ar')
      expect(t('common.dayOne')).toBe('يوم')
      expect(t('carrier.tripWeightExceeds', { max: 12 })).toBe('لا يمكن أن يتجاوز الوزن المتاح 12 كجم.')
      expect(t('common.dayOne', { defaultValue: 'لا' })).toBe('يوم')
    })

    it('UT-M114: returns the missing-key placeholder, and a default only when the key is absent', () => {
      expect(t('no.such.key')).toBe('[missing "en.no.such.key" translation]')
      expect(t('')).toBe('[missing "en." translation]')
      expect(t('no.such.key', { defaultValue: 'Saved copy' })).toBe('Saved copy')

      setAppLocaleSync('ar')
      expect(t('no.such.key')).toBe('[missing "ar.no.such.key" translation]')
      expect(t('')).toBe('[missing "ar." translation]')
      expect(t('no.such.key', { defaultValue: 'نسخة احتياطية' })).toBe('نسخة احتياطية')
    })
  })

  describe('requestErrorText', () => {
    it('UT-M115: maps request codes and known database phrases, and uses a general message otherwise', () => {
      for (const [code, english] of REQUEST_ERRORS) {
        expect(requestErrorText(code)).toBe(english)
      }
      expect(requestErrorText('  missing  ')).toBe('Enter the pickup and destination city and address.')
      expect(requestErrorText('Request not found')).toBe('Request not found.')
      expect(requestErrorText('Only requests with offers can be reopened')).toBe(
        'Only an offered request can be reopened.',
      )
      expect(requestErrorText('The shipment has already been picked up')).toBe(
        'This shipment can no longer be cancelled. Pickup has already started.',
      )
      expect(requestErrorText('Preferred pickup date is in the past')).toBe(
        'Use a pickup date of today or later, as YYYY-MM-DD.',
      )
      expect(requestErrorText('Not allowed')).toBe('You cannot change this request.')
      expect(requestErrorText('unknown_code')).toBe('Something went wrong. Try again.')
      expect(requestErrorText('')).toBe('')
      expect(requestErrorText('MISSING')).toBe('Something went wrong. Try again.')

      setAppLocaleSync('ar')
      for (const [code, , arabic] of REQUEST_ERRORS) {
        expect(requestErrorText(code)).toBe(arabic)
      }
      expect(requestErrorText('same_address ')).toBe('يجب أن يختلف موقع الاستلام عن موقع التسليم.')
      expect(requestErrorText('not a code')).toBe('حدث خطأ. حاول مرة أخرى.')
      expect(requestErrorText('The shipment has already been picked up')).toBe(
        'لا يمكن إلغاء هذه الشحنة؛ بدأ الاستلام بالفعل.',
      )
    })
  })

  describe('departureOffsetText', () => {
    it('UT-M116: rounds to a whole day, then phrases same-day, singular, and plural offsets in both languages', () => {
      expect(departureOffsetText(0)).toBe('Same day as departure')
      expect(departureOffsetText(0.49)).toBe('Same day as departure')
      expect(departureOffsetText(-0.5)).toBe('Same day as departure')

      expect(departureOffsetText(0.5)).toBe('1 day after departure')
      expect(departureOffsetText(1)).toBe('1 day after departure')
      expect(departureOffsetText(1.49)).toBe('1 day after departure')
      expect(departureOffsetText(-1)).toBe('1 day before departure')
      expect(departureOffsetText(-1.5)).toBe('1 day before departure')

      expect(departureOffsetText(1.5)).toBe('2 days after departure')
      expect(departureOffsetText(2)).toBe('2 days after departure')
      expect(departureOffsetText(-2.5)).toBe('2 days before departure')
      expect(departureOffsetText(-3)).toBe('3 days before departure')
      expect(departureOffsetText(Number.NaN)).toBe('NaN days before departure')

      setAppLocaleSync('ar')
      expect(departureOffsetText(0)).toBe('في يوم المغادرة نفسه')
      expect(departureOffsetText(1)).toBe('1 يوم بعد المغادرة')
      expect(departureOffsetText(-1)).toBe('1 يوم قبل المغادرة')
      expect(departureOffsetText(2)).toBe('2 أيام بعد المغادرة')
      expect(departureOffsetText(-3)).toBe('3 أيام قبل المغادرة')
    })
  })
})
