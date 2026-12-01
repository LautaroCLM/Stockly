import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  define: {
    // Commit que publica Vercel; en desarrollo, "local". Sentry lo usa para ubicar cada error.
    __APP_RELEASE__: JSON.stringify((process.env.VERCEL_GIT_COMMIT_SHA ?? 'local').slice(0, 7)),
  },
  plugins: [
    react(),
    VitePWA({
      // El usuario decide cuándo actualizar: así nadie pierde un formulario a medio cargar.
      registerType: 'prompt',
      includeAssets: ['stockly.png'],
      manifest: {
        name: 'Stockly',
        short_name: 'Stockly',
        description: 'Gestión comercial e inventario multiempresa',
        lang: 'es-AR',
        theme_color: '#060A13',
        background_color: '#060A13',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Solo los archivos de la app. Los datos del negocio nunca se guardan: siempre vienen de Supabase.
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Las librerías que casi no cambian van aparte: se bajan en paralelo y, tras una actualización de
        // Stockly, el equipo solo vuelve a bajar el código de la app y no estas.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'vendor-react';
          if (/node_modules\/@supabase\//.test(id)) return 'vendor-supabase';
          if (/node_modules\/(motion|motion-dom|motion-utils|framer-motion)\//.test(id)) return 'vendor-motion';
          return undefined;
        },
      },
    },
  },
  server: {
    port: 3000,
    open: false,
  },
});
