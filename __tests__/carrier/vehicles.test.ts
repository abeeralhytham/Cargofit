import { t } from '@/lib/i18n'
import type { PreviewVehicle, VehicleInput } from '@/lib/preview-vehicles'

type PreviewVehiclesModule = typeof import('@/lib/preview-vehicles')

const FROZEN_NOW = new Date('2026-11-24T09:00:00.000Z')

/** Fresh module state for every test — the vehicles array is a session singleton. */
function loadPreviewVehicles(): PreviewVehiclesModule {
  jest.resetModules()
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/preview-vehicles') as PreviewVehiclesModule
}

function validInput(overrides: Partial<VehicleInput> = {}): VehicleInput {
  return {
    vehicleType: 'Flatbed',
    plateNumber: 'JED 9001',
    cargoLengthCm: '500',
    cargoWidthCm: '200',
    cargoHeightCm: '180',
    maxPayloadKg: '4000',
    ...overrides,
  }
}

function sampleVehicle(overrides: Partial<PreviewVehicle> = {}): PreviewVehicle {
  return {
    id: 'vh-test',
    vehicleType: 'Box truck',
    plateNumber: 'TST 1000',
    cargoLengthCm: 100,
    cargoWidthCm: 50,
    cargoHeightCm: 40,
    maxPayloadKg: 1000,
    ...overrides,
  }
}

describe('Vehicles (preview-vehicles)', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: FROZEN_NOW })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  describe('vehicleCargoVolumeM3', () => {
    it('UT-M40: converts L×W×H centimetres to m³ for normal, seed, and tiny cargo sizes', () => {
      const { vehicleCargoVolumeM3, getPreviewVehicle } = loadPreviewVehicles()

      // 100 × 50 × 40 cm³ = 200_000 cm³ = 0.2 m³
      expect(vehicleCargoVolumeM3(sampleVehicle())).toBeCloseTo(0.2)

      // Seed vehicle vh-1001: 420 × 210 × 220 / 1_000_000 = 19.404
      const seed = getPreviewVehicle('vh-1001')
      expect(seed).not.toBeNull()
      expect(vehicleCargoVolumeM3(seed!)).toBeCloseTo(19.404)

      // Edge: very small positive dimensions
      expect(
        vehicleCargoVolumeM3(
          sampleVehicle({ cargoLengthCm: 1, cargoWidthCm: 1, cargoHeightCm: 1 }),
        ),
      ).toBeCloseTo(0.000001)
    })
  })

  describe('validateVehicleInput', () => {
    it('UT-M41: accepts a complete valid vehicle and trims type/plate before checking uniqueness', () => {
      const { validateVehicleInput } = loadPreviewVehicles()

      expect(validateVehicleInput(validInput())).toEqual({})
      expect(
        validateVehicleInput(
          validInput({
            cargoLengthCm: '40,5',
            cargoWidthCm: '١٫٥',
            cargoHeightCm: '١٢',
            maxPayloadKg: '٤٠,٥',
          }),
        ),
      ).toEqual({})
      expect(
        validateVehicleInput(
          validInput({
            vehicleType: '  Refrigerated van  ',
            plateNumber: '  DMM 2211  ',
            cargoLengthCm: '1e2',
            cargoWidthCm: ' 50.5 ',
            cargoHeightCm: '0.25',
            maxPayloadKg: '10.5',
          }),
        ),
      ).toEqual({})
    })

    it('UT-M42: rejects blank type/plate and duplicate plates ignoring case and surrounding spaces', () => {
      const { validateVehicleInput } = loadPreviewVehicles()

      expect(validateVehicleInput(validInput({ vehicleType: '' })).vehicleType).toBe(
        t('carrier.vehicleTypeRequired'),
      )
      expect(validateVehicleInput(validInput({ vehicleType: '   ' })).vehicleType).toBe(
        t('carrier.vehicleTypeRequired'),
      )

      expect(validateVehicleInput(validInput({ plateNumber: '' })).plateNumber).toBe(
        t('carrier.plateRequired'),
      )
      expect(validateVehicleInput(validInput({ plateNumber: '  ' })).plateNumber).toBe(
        t('carrier.plateRequired'),
      )

      // Seed plate is RUH 4821
      expect(validateVehicleInput(validInput({ plateNumber: 'RUH 4821' })).plateNumber).toBe(
        t('carrier.plateDuplicate'),
      )
      expect(validateVehicleInput(validInput({ plateNumber: 'ruh 4821' })).plateNumber).toBe(
        t('carrier.plateDuplicate'),
      )
      expect(validateVehicleInput(validInput({ plateNumber: '  Ruh 4821  ' })).plateNumber).toBe(
        t('carrier.plateDuplicate'),
      )
    })

    it('UT-M43: rejects empty, zero, negative, and non-numeric cargo dimensions and max payload', () => {
      const { validateVehicleInput } = loadPreviewVehicles()

      expect(validateVehicleInput(validInput({ cargoLengthCm: '' })).cargoLengthCm).toBe(
        t('carrier.vehicleLengthInvalid'),
      )
      expect(validateVehicleInput(validInput({ cargoLengthCm: '0' })).cargoLengthCm).toBe(
        t('carrier.vehicleLengthInvalid'),
      )
      expect(validateVehicleInput(validInput({ cargoLengthCm: '-10' })).cargoLengthCm).toBe(
        t('carrier.vehicleLengthInvalid'),
      )
      expect(validateVehicleInput(validInput({ cargoLengthCm: 'abc' })).cargoLengthCm).toBe(
        t('carrier.vehicleLengthInvalid'),
      )

      expect(validateVehicleInput(validInput({ cargoWidthCm: '0.0' })).cargoWidthCm).toBe(
        t('carrier.vehicleWidthInvalid'),
      )
      expect(validateVehicleInput(validInput({ cargoWidthCm: '  ' })).cargoWidthCm).toBe(
        t('carrier.vehicleWidthInvalid'),
      )

      expect(validateVehicleInput(validInput({ cargoHeightCm: '-1' })).cargoHeightCm).toBe(
        t('carrier.vehicleHeightInvalid'),
      )
      expect(validateVehicleInput(validInput({ cargoHeightCm: 'NaN' })).cargoHeightCm).toBe(
        t('carrier.vehicleHeightInvalid'),
      )

      expect(validateVehicleInput(validInput({ maxPayloadKg: '0' })).maxPayloadKg).toBe(
        t('carrier.vehiclePayloadInvalid'),
      )
      expect(validateVehicleInput(validInput({ maxPayloadKg: '-5' })).maxPayloadKg).toBe(
        t('carrier.vehiclePayloadInvalid'),
      )
      expect(validateVehicleInput(validInput({ maxPayloadKg: 'payload' })).maxPayloadKg).toBe(
        t('carrier.vehiclePayloadInvalid'),
      )

      const many = validateVehicleInput(
        validInput({
          vehicleType: '',
          plateNumber: '',
          cargoLengthCm: '0',
          cargoWidthCm: '-1',
          cargoHeightCm: '',
          maxPayloadKg: 'x',
        }),
      )
      expect(Object.keys(many).sort()).toEqual(
        [
          'cargoHeightCm',
          'cargoLengthCm',
          'cargoWidthCm',
          'maxPayloadKg',
          'plateNumber',
          'vehicleType',
        ].sort(),
      )
    })
  })

  describe('createPreviewVehicle', () => {
    it('UT-M44: creates a trimmed vehicle, prepends the list, and keeps cargo volume consistent', () => {
      const {
        createPreviewVehicle,
        getPreviewVehicle,
        listPreviewVehicles,
        vehicleCargoVolumeM3,
      } = loadPreviewVehicles()

      const created = createPreviewVehicle(
        validInput({
          vehicleType: '  Box truck  ',
          plateNumber: '  MED 3344  ',
          cargoLengthCm: '400',
          cargoWidthCm: '200',
          cargoHeightCm: '200',
          maxPayloadKg: '2500',
        }),
      )

      expect(created.id).toBe(`vh-${FROZEN_NOW.getTime()}`)
      expect(created.vehicleType).toBe('Box truck')
      expect(created.plateNumber).toBe('MED 3344')
      expect(created.cargoLengthCm).toBe(400)
      expect(created.cargoWidthCm).toBe(200)
      expect(created.cargoHeightCm).toBe(200)
      expect(created.maxPayloadKg).toBe(2500)
      expect(vehicleCargoVolumeM3(created)).toBeCloseTo(16)

      expect(listPreviewVehicles()[0]?.id).toBe(created.id)
      expect(getPreviewVehicle(created.id)?.plateNumber).toBe('MED 3344')
      // Returned row is a copy — mutating it must not change the store
      created.plateNumber = 'CHANGED'
      expect(getPreviewVehicle(created.id)?.plateNumber).toBe('MED 3344')
    })

    it('UT-M45: throws invalid for incomplete input, bad numbers, and duplicate plates', () => {
      const { createPreviewVehicle } = loadPreviewVehicles()

      expect(() => createPreviewVehicle(validInput({ vehicleType: '' }))).toThrow('invalid')
      expect(() => createPreviewVehicle(validInput({ plateNumber: '   ' }))).toThrow('invalid')
      expect(() => createPreviewVehicle(validInput({ cargoLengthCm: '0' }))).toThrow('invalid')
      expect(() => createPreviewVehicle(validInput({ cargoWidthCm: '-2' }))).toThrow('invalid')
      expect(() => createPreviewVehicle(validInput({ cargoHeightCm: 'nope' }))).toThrow('invalid')
      expect(() => createPreviewVehicle(validInput({ maxPayloadKg: '' }))).toThrow('invalid')
      expect(() => createPreviewVehicle(validInput({ plateNumber: 'ruh 4821' }))).toThrow('invalid')
    })
  })
})
