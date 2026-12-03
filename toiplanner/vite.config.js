import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import list from './api/restaurants.js';
import one from './api/restaurant.js';

// Жергілікті серверде Vercel функцияларының дәл өзін іске қосады.
const mount = (server) => {
  server.middlewares.use((req, res, next) => {
    const path = req.url.split('?')[0];
    if (path === '/api/restaurants') return list(req, res);
    if (path === '/api/restaurant') return one(req, res);
    next();
  });
};

export default defineConfig({
  plugins: [
    react(),
    { name: 'local-api', configureServer: mount, configurePreviewServer: mount },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'ToiPlanner',
        short_name: 'ToiPlanner',
        lang: 'kk',
        display: 'standalone',
        start_url: '/',
        theme_color: '#1f4d3a',
        background_color: '#faf7f0',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'catalog-api',
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 80, maxAgeSeconds: 86400 },
            },
          },
        ],
      },
    }),
  ],
});
