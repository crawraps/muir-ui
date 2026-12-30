import { useCallback } from 'react'
import { useSharedValue } from 'react-native-reanimated'
import { type ModalStateOptions, useModalState } from '../../../shared/overlay'

/** The state of a modal that is drawn as a sheet, which also waits for its parent's answer to a drag. */
export function useSheetState(options: Omit<ModalStateOptions, 'onCloseRefused'>) {
  const asking = useSharedValue(false)
  const onCloseRefused = useCallback(() => {
    asking.value = false
  }, [asking])
  return { ...useModalState({ ...options, onCloseRefused }), asking }
}
