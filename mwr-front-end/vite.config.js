import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    tailwindcss()
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  // Inject MWR_ENV into browser code (set it when running dev/build, e.g. MWR_ENV=qa)
  define: {
    MWR_ENV: JSON.stringify(process.env.MWR_ENV ?? 'development')
  }
})
