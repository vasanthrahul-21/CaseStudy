import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Firebase + Google Maps legitimately produce large bundles; suppress false-alarm warnings
    chunkSizeWarningLimit: 2000,
  },
})
