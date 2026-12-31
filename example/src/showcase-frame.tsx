import { type ColorScheme, createStyles, type EffectsQuality, type MotionStrength, OverlayHost, ThemeProvider, typeStyle, useTheme } from '@uilim/native-ui'
import { BlurBackdrop } from '@uilim/native-ui/blur'
import { StatusBar } from 'expo-status-bar'
import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { light } from './themes'

const themes = { light, dark: {} }
const SCHEMES: readonly ColorScheme[] = ['light', 'dark', 'system']
const MOTION_STRENGTHS: readonly MotionStrength[] = ['full', 'reduced', 'none']
const EFFECTS_QUALITIES: readonly EffectsQuality[] = ['high', 'low']

// Storybook mounts the frame anew for every story, and the choices have to outlive that
const choices = new Map<string, string>()
const storage = {
  get: (key: string) => choices.get(key) ?? null,
  set(key: string, value: string | null) {
    if (value === null) choices.delete(key)
    else choices.set(key, value)
  },
}

/** What every story is shown in: the theme, and a bar that switches the scheme, motion strength and effects. */
export function ShowcaseFrame({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider>
      <ThemeProvider storage={storage} themes={themes}>
        <OverlayHost blur={BlurBackdrop} closeLabel='Close'>
          <Frame>{children}</Frame>
        </OverlayHost>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}

function Frame({ children }: { children: ReactNode }) {
  const styles = useStyles()
  const { mode, scheme, setScheme, motionStrength, setMotionStrength, effectsQuality, setEffectsQuality } = useTheme()

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <View style={styles.bar}>
        <Choice label='Scheme' onChange={setScheme} options={SCHEMES} value={scheme} />
        <Choice label='Motion' onChange={setMotionStrength} options={MOTION_STRENGTHS} value={motionStrength} />
        <Choice label='Effects' onChange={setEffectsQuality} options={EFFECTS_QUALITIES} value={effectsQuality} />
      </View>
      <View style={styles.story}>{children}</View>
    </SafeAreaView>
  )
}

interface ChoiceProps<T extends string> {
  label: string
  options: readonly T[]
  value: T
  onChange(value: T): void
}

function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  const styles = useStyles()

  return (
    <View accessibilityLabel={label} accessibilityRole='radiogroup' style={styles.choice}>
      <Text style={styles.name}>{label}</Text>
      {options.map(option => (
        <Pressable
          accessibilityRole='radio'
          accessibilityState={{ checked: option === value }}
          key={option}
          onPress={() => onChange(option)}
          style={[styles.option, option === value && styles.selected]}
        >
          <Text style={option === value ? styles.selectedLabel : styles.label}>{option}</Text>
        </Pressable>
      ))}
    </View>
  )
}

const useStyles = createStyles(theme => ({
  root: { flex: 1, backgroundColor: theme.palette.background },
  bar: { gap: theme.spacing.xs, padding: theme.spacing.s, borderBottomWidth: 1, borderColor: theme.palette['outline-variant'] },
  story: { flex: 1 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  name: { ...typeStyle(theme, 'label', 'large'), width: 64, color: theme.palette['on-surface-variant'] },
  option: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xs,
    borderRadius: theme.shape.full,
    backgroundColor: theme.palette['surface-container-high'],
  },
  selected: { backgroundColor: theme.palette.primary },
  label: { ...typeStyle(theme, 'label', 'large'), color: theme.palette['on-surface'] },
  selectedLabel: { ...typeStyle(theme, 'label', 'large'), color: theme.palette['on-primary'] },
}))
