/**
 * Smoke check for the Jest + jest-expo environment only.
 * Not an application unit test — replace/extend with real tests later.
 */
describe('Jest environment', () => {
  it('runs TypeScript tests with the jest-expo preset', () => {
    expect(1 + 1).toBe(2)
  })
})
