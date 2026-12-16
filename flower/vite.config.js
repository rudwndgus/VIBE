import { defineConfig } from 'vite'
import notices from './notices.js'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build:single` produces one self-contained HTML file (fonts inlined)
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), notices(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'single' ? 'dist-single' : '../docs/flower', emptyOutDir: true, assetsInlineLimit: mode === 'single' ? 100_000_000 : 4096, chunkSizeWarningLimit: 2000 },
}))
