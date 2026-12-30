import { defineConfig } from 'vite'

// Relative addresses, because the portal serves the game under /thick-as-thieves/
export default defineConfig({
  base: './',
  build: { target: 'es2022' },
  server: { port: 5210, proxy: { '/ws': { target: 'ws://127.0.0.1:7490', ws: true }, '/nearby': 'http://127.0.0.1:7490' } },
})
