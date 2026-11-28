import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Proxies /api/** to the real Spring Boot backend during local dev,
    // so the browser sees everything as same-origin, no CORS
    // configuration needed on the backend at all. In production the
    // built assets are served by Spring Boot itself from the same
    // origin as the API (see infra/docker/Dockerfile), this proxy only
    // matters for `npm run dev`.
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
