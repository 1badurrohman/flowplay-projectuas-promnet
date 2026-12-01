import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  // host: true membuat dev server bisa dibuka dari perangkat lain di jaringan yang sama (HP).
  server: { host: true, port: 5173 },
  preview: { host: true, port: 5173 },
})
