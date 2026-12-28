import { expect, it } from '@jest/globals'
import { render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler'
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Portal } from 'react-native-teleport'

function Draggable() {
  const pan = usePanGesture({})
  const offset = useSharedValue(8)
  const style = useAnimatedStyle(() => ({ top: offset.get() }))
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={style} testID='draggable' />
    </GestureDetector>
  )
}

function Measurements() {
  const { height } = useReanimatedKeyboardAnimation()
  const { bottom } = useSafeAreaInsets()
  return <Text>{`keyboard ${height.get()}, inset ${bottom}`}</Text>
}

it('renders every native peer', async () => {
  await render(
    <GestureHandlerRootView>
      <Portal hostName='x'>
        <Text>inside</Text>
      </Portal>
      <Animated.View testID='animated' />
      <Draggable />
      <Measurements />
    </GestureHandlerRootView>,
  )

  expect(screen.getByText('inside')).toBeTruthy()
  expect(screen.getByTestId('animated')).toBeTruthy()
  expect(screen.getByTestId('draggable')).toHaveStyle({ top: 8 })
  expect(screen.getByText('keyboard 0, inset 0')).toBeTruthy()
})
