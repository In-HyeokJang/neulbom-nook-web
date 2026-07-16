import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { resolve } from 'node:path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // 개발 프록시 타겟. 미설정 시 로컬 nook-api(8080).
  // 로컬에 API를 못 띄우는 환경(Docker 불가 등)에서는 .env.local 에
  // VITE_PROXY_TARGET=https://<배포된-API> 를 넣으면 배포 API로 붙는다.
  // 프록시 경유라 브라우저 기준 same-origin → CORS 설정 변경 불필요.
  const proxyTarget = env.VITE_PROXY_TARGET || 'http://localhost:8080'

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'icon.svg'],
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              },
            },
          ],
        },
        manifest: {
          name: 'Nook 스마트팜',
          short_name: 'Nook',
          description: '내 화분을 스마트하게 관리하세요',
          theme_color: '#22C55E',
          background_color: '#F8F9FA',
          display: 'standalone',
          orientation: 'portrait',
          scope: '/',
          start_url: '/home',
          lang: 'ko',
          categories: ['lifestyle', 'utilities'],
          icons: [
            { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
            {
              src: '/pwa-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
            { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
          ],
        },
      }),
    ],
    resolve: {
      alias: { '@': resolve(__dirname, 'src') },
    },
    server: {
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              // 브라우저는 same-origin POST에도 Origin 헤더를 붙인다. 배포 API의 CORS 허용
              // 오리진에는 localhost가 없으므로 그대로 전달하면 "Invalid CORS request" 403이 난다.
              // 이 프록시는 서버사이드에서 대신 호출하는 것이라 CORS 대상이 아니므로 Origin을 뗀다.
              // (서버의 CORS 설정을 느슨하게 푸는 것보다 안전하다 — 운영 정책은 그대로 둔다.)
              proxyReq.removeHeader('origin')
            })
          },
        },
      },
    },
  }
})
