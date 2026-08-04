import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * The screenshot harness writes PNGs into `shots/` while the page it is
 * driving is still open. Vite's default watcher treats those writes as source
 * changes and full-reloads the page mid-run, which destroys the game handle
 * and makes a healthy build look broken. Nothing outside `src/`, `public/` and
 * `index.html` can affect the bundle, so the review artefacts are ignored.
 *
 * `ignored` replaces chokidar's defaults rather than extending them, so the
 * usual suspects have to be repeated here or the watcher walks node_modules.
 */
export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',

      // -----------------------------------------------------------------------
      // Static assets to pre-cache at install time
      // -----------------------------------------------------------------------
      includeAssets: [
        'logo.png',
        'og-preview.png',
        'manifest.json',
        'audio/**/*.mp3',
      ],

      // -----------------------------------------------------------------------
      // Web App Manifest — delegates to public/manifest.json for the rich
      // version, but also inlines a minimal copy here for fast validation.
      // -----------------------------------------------------------------------
      manifest: {
        name: 'Phum Angkor 3D — ភូមិអង្គរ ៣ឌី',
        short_name: 'Phum Angkor',
        description: 'ហ្គេម 3D ខ្មែរ — An Immersive Cambodian Heritage Adventure Game by Rotana NOB.',
        theme_color: '#0b101a',
        background_color: '#0b101a',
        display: 'fullscreen',
        orientation: 'landscape',
        lang: 'km',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'logo.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'logo.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'logo.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },

      // -----------------------------------------------------------------------
      // Workbox caching strategies
      //
      // Strategy breakdown:
      //  • JS / CSS / HTML  → CacheFirst (they're hashed; never stale)
      //  • Images           → CacheFirst with 30-day expiry
      //  • Audio (MP3)      → StaleWhileRevalidate — serve cached, fetch update
      //    in background. Avoids blocking gameplay on slow connections.
      //  • Google Fonts     → StaleWhileRevalidate (external CDN)
      // -----------------------------------------------------------------------
      workbox: {
        // Precache all built JS, CSS, HTML, and static assets
        globPatterns: ['**/*.{js,css,html,ico,svg}'],

        // Don't try to precache huge audio or image blobs — handle them at
        // runtime via the strategies below instead.
        globIgnores: ['**/node_modules/**', '**/*.map'],

        // Runtime caching strategies
        runtimeCaching: [
          // Static images (logo, og-preview) → Cache First, 30 days
          {
            urlPattern: /\.(?:png|jpg|jpeg|gif|webp|svg)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'phum-angkor-images',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
              },
            },
          },

          // Audio (MP3) → StaleWhileRevalidate so game never stalls
          {
            urlPattern: /\.(?:mp3|ogg|wav)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'phum-angkor-audio',
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 14 * 24 * 60 * 60, // 14 days
              },
            },
          },

          // 3D assets (if loaded via fetch) → Network First with cache fallback
          {
            urlPattern: /\.(?:gltf|glb|bin|ktx2)$/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'phum-angkor-3d-assets',
              networkTimeoutSeconds: 10,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
              },
            },
          },

          // Google Fonts → StaleWhileRevalidate
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'phum-angkor-fonts',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 365 * 24 * 60 * 60, // 1 year
              },
            },
          },
        ],

        // Clean up old caches when SW updates
        cleanupOutdatedCaches: true,

        // Skip waiting so the new SW activates immediately
        skipWaiting: true,
        clientsClaim: true,
      },

      // Dev mode: enable for local PWA testing
      devOptions: {
        enabled: false, // Set to true to test PWA locally
        type: 'module',
      },
    }),
  ],

  /**
   * The creature turntable at `/viewer.html` is a second entry point. Vite only
   * builds `index.html` unless the others are named, so without this the
   * turntable works under `npm run dev` and 404s everywhere else.
   */
  build: {
    // Target modern browsers with native ES modules for smaller bundles
    target: 'esnext',

    // Chunk splitting: separate Three.js from game code for better caching
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        viewer: fileURLToPath(new URL('./viewer.html', import.meta.url)),
      },
      output: {
        // Manual chunking: isolate large vendor libs for better cache longevity
        manualChunks(id: string) {
          if (id.includes('node_modules/three')) return 'vendor-three';
          if (id.includes('node_modules/')) return 'vendor-other';
        },
      },
    },

    // Increase warning limit for Three.js (it's large by nature)
    chunkSizeWarningLimit: 2500,
  },

  server: {
    watch: {
      ignored: [
        '**/node_modules/**',
        '**/.git/**',
        '**/dist/**',
        '**/shots/**',
      ],
    },
  },
});
