import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Dev: API proxied to FastAPI on :8000. Demo build is served by FastAPI itself.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
  build: { chunkSizeWarningLimit: 2000 },
})
