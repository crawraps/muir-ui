import 'react-native-gesture-handler/jestSetup'
import { setUpTests } from 'react-native-reanimated'

jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'))
jest.mock('react-native-keyboard-controller', () => require('react-native-keyboard-controller/jest'))
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default)
jest.mock('react-native-teleport', () => require('react-native-teleport/jest'))

setUpTests()
