/**
 * LOCAL DEVELOPMENT Vite config
 *
 * Extends the base vite.config.js with local overrides.
 * Run with: npx vite --config vite.config.local.js
 *
 * This file is a PERMANENT addition - it does not conflict with Base44
 * because Base44 doesn't track it.
 */
import { defineConfig } from 'vite'
import path from 'path'

// Import base config to extend (inherits Base44 updates)
import baseConfig from './vite.config.js'

export default defineConfig({
  ...baseConfig,
  resolve: {
    ...baseConfig.resolve,
    alias: [
      // LOCAL OVERRIDE: Use mocked base44Client for local development
      // This MUST come before the @ alias to take precedence
      {
        find: '@/api/base44Client',
        replacement: path.resolve(__dirname, './src/api/base44Client.local.js'),
      },
      {
        find: '@',
        replacement: path.resolve(__dirname, './src'),
      },
    ],
  },
})
