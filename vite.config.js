import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// The browser calls /api/... on the Vite server; Vite forwards it to the attendance proxy backend.
// Change the target with BACKEND_URL in .env (default http://localhost:5000).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxy = { '/api': { target: env.BACKEND_URL || 'http://localhost:5000', changeOrigin: true } }
  return { plugins: [react()], server: { proxy }, preview: { proxy } }
})
