/** Saudi cities for carrier trip origin and destination pickers. */
export const saudiCities = [
  'Riyadh',
  'Jeddah',
  'Dammam',
  'Khobar',
  'Dhahran',
  'Madinah',
  'Makkah',
  'Taif',
  'Abha',
  'Khamis Mushait',
  'Tabuk',
  'Hail',
  'Buraydah',
  'Unaizah',
  'Jazan',
  'Najran',
  'Yanbu',
  'Jubail',
  'Al Ahsa',
  'Qassim',
] as const

export type SaudiCity = (typeof saudiCities)[number]
