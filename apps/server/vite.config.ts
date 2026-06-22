import { defineConfig } from 'vite'
import { nodePoc } from '@poc/vite-plugin'

// Everything the POC does lives in the plugin. Run with `vite` / `vite build`
// / `vite preview` — no standalone node entry.
export default defineConfig({
  plugins: [nodePoc()],
})
