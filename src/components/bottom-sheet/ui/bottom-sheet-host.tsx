import { useCallback, useContext, useMemo, useState } from 'react'
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated'
import { hideFromScreenReaders, ModalSlotHosts, topSlot, useModalHost } from '../../../shared/overlay'
import { stackSheets } from '../lib/stack-sheets'
import type { BottomSheetHostProps } from '../model/properties'
import { type HostedSheet, type SheetHost, SheetHostContext } from '../model/sheet-host-context'

/**
 * A part of a screen that sheets written in it push up as they open, instead of covering it. A host inside another only
 * lays out its content: its sheets open in the outer one.
 */
export function BottomSheetHost(props: BottomSheetHostProps) {
  const outer = useContext(SheetHostContext)
  if (!outer) return <OuterHost {...props} />

  const { insets, style, contentStyle, children, ...rest } = props
  return (
    <View {...rest} style={[styles.root, style]}>
      <View style={[styles.inset, paddingOf(insets)]}>
        <View style={[styles.content, contentStyle]}>{children}</View>
      </View>
    </View>
  )
}

function OuterHost({ insets, style, contentStyle, children, onLayout, ...props }: BottomSheetHostProps) {
  const { slots, places } = useModalHost()
  const [sheets, setSheets] = useState<readonly (HostedSheet | null)[]>([])
  const addSheet = useCallback((slot: number, sheet: HostedSheet) => {
    setSheets(current => Array.from({ length: Math.max(current.length, slot + 1) }, (_, index) => (index === slot ? sheet : (current[index] ?? null))))
    return () => setSheets(current => current.map(other => (other === sheet ? null : other)))
  }, [])

  const stack = useDerivedValue(() => stackSheets(sheets.map(sheet => sheet?.pixels.value ?? 0)))
  const uncovered = useDerivedValue(() => {
    let left = 1
    return sheets
      .map(sheet => sheet?.progress.value ?? 0)
      .reverse()
      .map(progress => {
        const own = left
        left *= 1 - progress
        return own
      })
      .reverse()
  })
  const lifted = useAnimatedStyle(() => ({
    transform: [{ translateY: 0 - stack.value.lift - Math.max(0, ...sheets.map(sheet => sheet?.raised.value ?? 0)) }],
  }))

  const { top = 0, bottom = 0, start = 0, end = 0 } = insets ?? {}
  const outerHeight = useSharedValue(0)
  const height = useDerivedValue(() => Math.max(0, outerHeight.value - top - bottom))
  const context = useMemo<SheetHost>(
    () => ({ modals: { slots, places }, height, insets: { top, bottom, start, end }, stack, uncovered, addSheet }),
    [slots, places, height, top, bottom, start, end, stack, uncovered, addSheet],
  )

  return (
    <SheetHostContext value={context}>
      <View
        {...props}
        onLayout={(event: LayoutChangeEvent) => {
          outerHeight.value = event.nativeEvent.layout.height
          onLayout?.(event)
        }}
        style={[styles.root, style]}
      >
        {/* Never collapsed, or hiding it would insert a native view and move all of it there */}
        <View {...hideFromScreenReaders(topSlot(slots) !== -1)} collapsable={false} style={[styles.inset, paddingOf(insets)]}>
          <View style={styles.box}>
            <Animated.View style={[styles.content, contentStyle, lifted]}>{children}</Animated.View>
          </View>
        </View>
        <ModalSlotHosts places={places} slots={slots} />
      </View>
    </SheetHostContext>
  )
}

const paddingOf = ({ top, bottom, start, end }: NonNullable<BottomSheetHostProps['insets']> = {}) => ({
  paddingTop: top,
  paddingBottom: bottom,
  paddingStart: start,
  paddingEnd: end,
})

const styles = StyleSheet.create({
  root: { flex: 1 },
  inset: { flex: 1 },
  // Lifted content ends at the insets, as the sheets do
  box: { flex: 1, overflow: 'hidden' },
  content: { flex: 1 },
})
