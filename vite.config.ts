import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { askClaude } from './server/askClaude.ts'

export default defineConfig({
  // Relative URLs, so the app also works under the /leetcodeteacher/ path on GitHub Pages.
  base: './',
  plugins: [react(), askClaude()],
  worker: { format: 'es' },
  test: { environment: 'node', include: ['src/**/*.test.{ts,tsx}'] },
})
