import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// Configuración de los tests (npm test): solo el alias @ → src.
// No usa vite.config.js para no cargar los plugins del build (PWA, sitemap…): el del sitemap
// escribe en dist/ al terminar y en el deploy los tests corren antes de que exista.
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  test: {
    include: ['tests/**/*.test.js'],
    environment: 'node'
  }
})
