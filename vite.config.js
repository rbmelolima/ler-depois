import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Folio — Leitor de Links',
        short_name: 'Folio',
        description: 'Sua biblioteca pessoal de links para ler com calma.',
        lang: 'pt-BR',
        theme_color: '#f4f6f3',
        background_color: '#f4f6f3',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\/(extract|metadata)$/.test(url.pathname),
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
})
