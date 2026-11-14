import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // The web client reads its settings from the same .env file as the server.
  envDir: '..',
})
