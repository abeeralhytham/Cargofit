/** cities.name_en, in table order. The trip picker must use these spellings. */
export const saudiCities = [
  'Riyadh',
  'Jeddah',
  'Makkah',
  'Madinah',
  'Dammam',
  'Khobar',
  'Dhahran',
  'Jubail',
  'Hofuf',
  'Taif',
  'Yanbu',
  'Al Kharj',
  'Buraidah',
  'Unaizah',
  'Hail',
  'Tabuk',
  'Abha',
  'Khamis Mushait',
  'Jazan',
  'Najran',
  'Al Baha',
  'Arar',
  'Sakaka',
] as const

export type SaudiCity = (typeof saudiCities)[number]
