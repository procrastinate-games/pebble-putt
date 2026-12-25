import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  server: { port: 3000 },
  build: { target: 'es2020', assetsInlineLimit: 100000, chunkSizeWarningLimit: 700 },
})
