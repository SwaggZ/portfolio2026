import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import resumePdf from './src/resume/resumePdfPlugin'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), resumePdf()],
})
