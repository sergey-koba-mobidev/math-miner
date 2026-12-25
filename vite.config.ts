import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  base: '/math-miner/',
  // Lets the e2e container reach the preview server by its compose service name.
  preview: { allowedHosts: ['preview'] },
  // Keep supporting older iPhones and iPads
  build: { target: ['es2020', 'safari14'] },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Math Miner',
        short_name: 'Math Miner',
        description: 'Your mission is to dig as deep as you can! Uncover rare treasures, defeat powerful monsters, and upgrade your equipment to become the ultimate Math Miner.',
        theme_color: '#3a2d27',
        background_color: '#3a2d27',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      }
    })
  ],
})