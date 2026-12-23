import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
    // Cargado directamente por Node no encuentra jsPDF; procesado por Vite sí.
    server: { deps: { inline: ['svg2pdf.js'] } },
    setupFiles: './src/setupTests.ts',
  },
})
