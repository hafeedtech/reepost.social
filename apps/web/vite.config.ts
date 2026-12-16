import { defineConfig, type Plugin } from 'vite'

import { DevToolsVite } from '@effect/ui-devtools/node'
import tailwindcss from '@tailwindcss/vite'

import { ANALYTICS_TAGS } from './src/analytics'

// Adds the audience measurement to `index.html` (see src/analytics.ts).
const analytics = (): Plugin => ({
  name: 'analytics',
  transformIndexHtml: () => ANALYTICS_TAGS.map(tag => ({ ...tag })),
})

export default defineConfig({
  // NOTE: the devtools plugin only runs during `vite dev`: it adds the
  // inspector overlay, hot redraws (restoring the Model across reloads) and
  // the MCP server on http://127.0.0.1:4774/mcp. Builds are unaffected.
  plugins: [tailwindcss(), DevToolsVite.plugin(), analytics()],
  optimizeDeps: {
    entries: ['src/entry.ts'],
  },
})
