import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const base = process.env.GITHUB_PAGES === 'true' ? '/ruangtim/' : '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg'],
      manifest: {
        id: base,
        name: 'Ruang Tim — Kerja bareng, lebih ringan',
        short_name: 'Ruang Tim',
        description: 'Ruang kerja tim real-time untuk chat, perintah kerja, dan progres tugas.',
        lang: 'id-ID',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        theme_color: '#0f766e',
        background_color: '#f4f7f6',
        icons: [
          { src: `${base}favicon.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        navigateFallback: `${base}index.html`,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        cleanupOutdatedCaches: true,
        importScripts: ['notification-sw.js'],
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: { enabled: true, type: 'module' },
    }),
  ],
  server: { host: '0.0.0.0', port: 3000, strictPort: true },
})
