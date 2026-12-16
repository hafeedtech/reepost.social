import { defineConfig } from 'vite'

import { DevToolsVite } from '@effect/ui-devtools/node'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // NOTE: the devtools plugin only runs during `vite dev`: it adds the
  // inspector overlay, hot redraws (restoring the Model across reloads) and
  // the MCP server on http://127.0.0.1:4774/mcp. Builds are unaffected.
  plugins: [tailwindcss(), DevToolsVite.plugin()],
  optimizeDeps: {
    entries: ['src/entry.ts'],
  },
})
