import { defineConfig } from 'vite'
import { shell } from '../operations/shell.mjs'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'operations-header',
    transformIndexHtml(html) {
      return html.replace('<body>', '<body>' + shell('console'))
    },
  }],
})
