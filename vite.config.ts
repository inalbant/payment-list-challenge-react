import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode }) => ({
  plugins: [react()],
  // public/ contains only the MSW worker. Keep it out of real API builds.
  publicDir: command === 'serve' || mode === 'demo' ? 'public' : false,
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: ['.vm-provider.internal', 'hrcdn.net'],
  },
}))
