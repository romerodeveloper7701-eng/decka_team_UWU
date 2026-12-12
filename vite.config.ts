import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Outside Deska there is no /__deska/sdk.js. Serve an empty stub in dev/preview
// so standalone runs have no 404 in the console. Deska serves the real SDK.
function deskaSdkStub(): Plugin {
  const handler = (req: { url?: string }, res: any, next: () => void) => {
    if (req.url?.split('?')[0] === '/__deska/sdk.js') {
      res.setHeader('Content-Type', 'text/javascript')
      res.end('/* standalone: Deska SDK not present */')
      return
    }
    next()
  }
  return {
    name: 'deska-sdk-stub',
    configureServer(server) { server.middlewares.use(handler) },
    configurePreviewServer(server) { server.middlewares.use(handler) },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), deskaSdkStub()],
  build: { outDir: 'dist', assetsDir: 'assets', sourcemap: false },
})
