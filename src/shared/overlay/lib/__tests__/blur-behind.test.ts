import { expect, it } from '@jest/globals'
import { blurBehind } from '../blur-behind'

it.each<[string, Parameters<typeof blurBehind>[0], number[]]>([
  ['nothing blurs without a scrim', [], [0]],
  ['one scrim blurs what is behind it', [{ blur: 16, shown: 1 }], [16, 0]],
  [
    'a dialog half open over a sheet leaves the app as blurred as before',
    [
      { blur: 16, shown: 0.5 },
      { blur: 16, shown: 0.5 },
    ],
    [16, 8, 0],
  ],
  [
    'only the newest of two open ones blurs, and with its own strength',
    [
      { blur: 16, shown: 0 },
      { blur: 24, shown: 1 },
    ],
    [24, 24, 0],
  ],
  ['a negative blur is none', [{ blur: -4, shown: 1 }], [0, 0]],
])('%s', (_, scrims, blurs) => {
  expect(blurBehind(scrims)).toEqual(blurs)
})
