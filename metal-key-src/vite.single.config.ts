// Builds one self-contained HTML file (all JS, CSS, fonts and icons inlined) that opens from disk.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: './',
  resolve: { alias: { 'virtual:pwa-register/react': fileURLToPath(new URL('./src/single/pwa-stub.ts', import.meta.url)) } },
  build: { outDir: 'dist-single', emptyOutDir: true, assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 10_000, cssCodeSplit: false },
  plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })],
});
