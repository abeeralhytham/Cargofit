import { validateNewPackage, type NewPackageInput } from '@/lib/queries/packages'

function validPackage(overrides: Partial<NewPackageInput> = {}): NewPackageInput {
  return {
    description: 'Retail cartons',
    lengthCm: 60,
    widthCm: 40,
    heightCm: 40,
    weightKg: 18,
    quantity: 2,
    ...overrides,
  }
}

describe('validateNewPackage', () => {
  it('UT-M12: accepts a complete valid package and the minimum quantity of 1', () => {
    expect(validateNewPackage(validPackage())).toBeNull()
    expect(validateNewPackage(validPackage({ quantity: 1 }))).toBeNull()
  })

  it('UT-M13: returns package_description for empty or whitespace-only descriptions', () => {
    expect(validateNewPackage(validPackage({ description: '' }))).toBe('package_description')
    expect(validateNewPackage(validPackage({ description: '   ' }))).toBe('package_description')
  })

  it('UT-M14: returns package_size for zero, negative, NaN, and non-finite dimensions', () => {
    expect(validateNewPackage(validPackage({ lengthCm: 0 }))).toBe('package_size')
    expect(validateNewPackage(validPackage({ widthCm: -1 }))).toBe('package_size')
    expect(validateNewPackage(validPackage({ heightCm: Number.NaN }))).toBe('package_size')
    expect(validateNewPackage(validPackage({ heightCm: Number.POSITIVE_INFINITY }))).toBe(
      'package_size',
    )
  })

  it('UT-M15: returns package_weight for zero or negative weight', () => {
    expect(validateNewPackage(validPackage({ weightKg: 0 }))).toBe('package_weight')
    expect(validateNewPackage(validPackage({ weightKg: -0.5 }))).toBe('package_weight')
  })

  it('UT-M16: returns package_quantity for zero, fractional, and negative quantities', () => {
    expect(validateNewPackage(validPackage({ quantity: 0 }))).toBe('package_quantity')
    expect(validateNewPackage(validPackage({ quantity: 1.5 }))).toBe('package_quantity')
    expect(validateNewPackage(validPackage({ quantity: -2 }))).toBe('package_quantity')
  })
})
