import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: { outDir: '../metal-key', emptyOutDir: true, chunkSizeWarningLimit: 1600 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['logo.svg', 'apple-touch-icon.png', 'favicon.svg'],
      manifest: {
        name: 'ASAROLL METAL KEY — کلید هوشمند فلزات و مقاطع صنعتی آسارول',
        short_name: 'Metal Key',
        description: 'Materials Intelligence for Engineering — از شناسایی متریال تا محاسبات مهندسی',
        lang: 'fa', dir: 'rtl', display: 'standalone', orientation: 'any',
        start_url: './', scope: './',
        background_color: '#4A203B', theme_color: '#4A203B',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: { include: ['tests/**/*.test.ts'] },
} as any);
