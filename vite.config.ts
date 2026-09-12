import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/one-night-werewolf-host/',
  plugins: [react()],
})
