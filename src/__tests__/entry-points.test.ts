import { expect, it, jest } from '@jest/globals'

jest.mock('expo-blur', () => {
  throw new Error('expo-blur is not installed')
})

it('the main entry point works without expo-blur, and only /blur needs it', () => {
  expect(jest.requireActual<object>('../index')).toHaveProperty('OverlayHost')
  expect(() => jest.requireActual('../blur')).toThrow('expo-blur is not installed')
})
