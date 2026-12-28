const path = require('node:path')
const { getDefaultConfig } = require('@expo/metro-config')
const { withStorybook } = require('@storybook/react-native/withStorybook')
const { withMetroConfig } = require('react-native-monorepo-config')

const root = path.resolve(__dirname, '..')

// Storybook can only be told these through the environment
process.env.STORYBOOK_SERVER ??= 'false'
process.env.STORYBOOK_DISABLE_TELEMETRY ??= 'true'

/**
 * Metro configuration
 * https://metrobundler.dev/docs/configuration/
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = withMetroConfig(getDefaultConfig(__dirname), {
  root,
  dirname: __dirname,
  conditions: ['uilim-native-ui-source'],
})

module.exports = withStorybook(config, { configPath: path.resolve(__dirname, '.rnstorybook'), liteMode: true })
