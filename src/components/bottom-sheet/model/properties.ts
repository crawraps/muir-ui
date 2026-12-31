import type { ReactNode, Ref } from 'react'
import type { StyleProp, ViewInstance, ViewProps, ViewStyle } from 'react-native'
import type { ModalProps } from '../../../shared/overlay'

export interface BottomSheetTokens {
  /** Background of the sheet. */
  containerColor: string
  /** Corner radius; the bottom corners are square outside a `BottomSheetHost`. */
  shape: number
  /** Space between the sheet's edges and its content, and around the handle. */
  padding: number
  /** Space between the sheet and what it pushes up, in a `BottomSheetHost`. */
  gap: number
  /** Colour of the handle, which is drawn at an opacity of 0.4. */
  thumbColor: string
  /** Width of the handle. */
  thumbWidth: number
  /** Height of the handle. */
  thumbHeight: number
  /** Drawn over what is behind the sheet, at `scrimOpacity`. */
  scrimColor: string
  /** How strongly it dims, 0–1. By default more where scrims do not blur: with low effects, below Android 12, and on iOS without the `OverlayHost`'s `blur`. */
  scrimOpacity: number
  /** How much what is behind the sheet blurs, in dp. It counts only where scrims blur. */
  scrimBlur: number
  /** How strong the noise over the blur is, 0–1. It counts only where scrims blur. */
  scrimGrainOpacity: number
}

export interface BottomSheetProps extends ModalProps {
  /**
   * The heights the sheet rests at, in percent of its room, lowest first. It opens at the first and is as tall as the
   * highest. Without them it is as tall as its content.
   */
  snapPoints?: number[]
  /** Whether the sheet follows Android's back gesture before it closes, with full motion only. Defaults to `true`. */
  backPreview?: boolean
  /** Whether what is below is dimmed and blurred; it is out of reach either way. Defaults to `true`, unless a snap point reaches 100. */
  scrim?: boolean
  /** Restyles this sheet only. */
  tokens?: Partial<BottomSheetTokens>
  /**
   * The sheet scrolls it once it is taller than the sheet. Lists and pagers in it may scroll sideways, but not up and down
   * by themselves: a pull down would drag the sheet as well. The text of a `multiline` `TextField` may: a pull down scrolls
   * it back first, and drags the sheet from its top. React Native's own multiline `TextInput` does not have this.
   *
   * Strings and numbers need a `Text`, or React Native does not draw them.
   */
  children?: ReactNode
}

export interface BottomSheetHostProps extends Omit<ViewProps, 'style'> {
  /** Space around the content and the sheets, such as the safe areas and a layout's margins. The scrim covers it too. */
  insets?: Partial<{ top: number; bottom: number; start: number; end: number }>
  /** For the area with its insets. It fills its parent by default, and should reach the bottom of the screen. */
  style?: StyleProp<ViewStyle>
  /** For the box around the content. */
  contentStyle?: StyleProp<ViewStyle>
  /** Reaches the root view. */
  ref?: Ref<ViewInstance>
}
