import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { nitro } from 'nitro/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// In dev, Nitro treats every request made by a media element (<audio>, <img>...)
// as a static asset and answers 404 without reaching the server routes. Our
// files are served by /api routes, so present those requests as plain fetches.
const apiMediaRequests = (): Plugin => ({
  name: 'chorale:api-media-requests',
  apply: 'serve',
  enforce: 'pre',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url?.startsWith('/api/')) req.headers['sec-fetch-dest'] = 'empty'
      next()
    })
  },
})

const config = defineConfig({
  server: { port: 3000 },
  resolve: { tsconfigPaths: true },
  plugins: [
    apiMediaRequests(),
    devtools(),
    tailwindcss(),
    tanstackStart(),
    nitro({ preset: 'node-server' }),
    // react's vite plugin must come after start's vite plugin
    viteReact(),
  ],
})

export default config
