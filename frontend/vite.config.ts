import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  plugins: [svelte()],
  server: {
    port: 5757,
    host: true, // Allow external access
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      'docu.platka.io',
      '.platka.io' // Allow all subdomains
    ]
  }
})
