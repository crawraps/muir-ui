import { createStyles, defaultTheme, type FontFamily, ThemeProvider, type TypeScale, type TypeScaleSize, typeStyle, useTheme } from '@uilim/native-ui'
import { StatusBar } from 'expo-status-bar'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { light } from './themes'

const themes = { light, dark: {} }
const SCHEMES = ['light', 'dark', 'system'] as const
const SIZES: readonly TypeScaleSize[] = ['large', 'medium', 'small']
const FAMILIES: readonly FontFamily[] = ['brand', 'plain', 'monospace']

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider themes={themes}>
        <ThemeScreen />
      </ThemeProvider>
    </SafeAreaProvider>
  )
}

function ThemeScreen() {
  const styles = useStyles()
  const { theme, mode, scheme, setScheme } = useTheme()

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <View style={styles.row}>
        {SCHEMES.map(option => (
          <Pressable
            accessibilityRole='radio'
            accessibilityState={{ checked: option === scheme }}
            key={option}
            onPress={() => setScheme(option)}
            style={[styles.option, option === scheme && styles.selected]}
          >
            <Text style={option === scheme ? styles.selectedLabel : styles.label}>{option}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Colours</Text>
        <View style={styles.wrap}>
          {Object.entries(theme.palette).map(([name, color]) => (
            <View key={name} style={styles.swatch}>
              <View style={[styles.color, { backgroundColor: color }]} />
              <Text style={styles.caption}>{name}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.heading}>Type</Text>
        {(Object.keys(theme.typeface.typeScale) as TypeScale[]).flatMap(scale =>
          SIZES.map(size => (
            <Text key={`${scale}-${size}`} style={[typeStyle(theme, scale, size), styles.text]}>
              {`${scale} ${size}`}
            </Text>
          )),
        )}
        {FAMILIES.map(family => (
          <Text key={family} style={[typeStyle(theme, 'body', 'large', family), styles.text]}>
            {family}
          </Text>
        ))}

        <Text style={styles.heading}>Shape</Text>
        <View style={styles.wrap}>
          {Object.entries(theme.shape).map(([name, radius]) => (
            <View key={name} style={styles.swatch}>
              <View style={[styles.shape, { borderRadius: radius }]} />
              <Text style={styles.caption}>{name}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const useStyles = createStyles(theme => ({
  root: { flex: 1, backgroundColor: theme.palette.background },
  row: { flexDirection: 'row', gap: theme.spacing.xs, padding: theme.spacing.s },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs },
  content: { padding: theme.spacing.s, gap: theme.spacing.xs },
  option: { flex: 1, alignItems: 'center', padding: theme.spacing.xs, borderRadius: theme.shape.full, backgroundColor: theme.palette['surface-container-high'] },
  selected: { backgroundColor: theme.palette.primary },
  label: { ...typeStyle(theme, 'label', 'large'), color: theme.palette['on-surface'] },
  selectedLabel: { ...typeStyle(theme, 'label', 'large'), color: theme.palette['on-primary'] },
  heading: { ...typeStyle(theme, 'headline', 'small'), color: theme.palette['on-background'], marginTop: theme.spacing.s },
  text: { color: theme.palette['on-background'] },
  caption: { ...typeStyle(theme, 'label', 'small'), color: theme.palette['on-surface-variant'], textAlign: 'center' },
  swatch: { width: 96, alignItems: 'center', gap: theme.spacing.xxs },
  color: { width: 96, height: 48, borderRadius: defaultTheme.shape.small, borderWidth: 1, borderColor: theme.palette['outline-variant'] },
  shape: { width: 96, height: 64, backgroundColor: theme.palette['primary-container'] },
}))
