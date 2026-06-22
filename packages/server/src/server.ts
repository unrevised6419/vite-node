// Dual-purpose production module. `vite build` bundles it to dist/server.js
// (with @poc/core inlined), so production runs `node dist/server.js` with zero
// Vite at runtime.
//   - run directly (`node dist/server.js`) -> starts the HTTP server
//   - imported (e.g. `vite preview`'s ModuleRunner) -> just exposes `handle`
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { handle } from './entry-server.ts'

export { handle }

// Listen only when executed directly, not when imported.
const isMain = import.meta.url === pathToFileURL(process.argv[1] ?? '').href
if (isMain) {
  const PORT = Number(process.env.PORT ?? 8080)
  createServer((req, res) => {
    try {
      const data = handle(req.url ?? '/')
      res.statusCode = 200
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(data, null, 2))
    } catch (e) {
      res.statusCode = 500
      res.end((e as Error).stack)
    }
  }).listen(PORT, () => {
    console.log(`PROD (no vite) http://localhost:${PORT}`)
  })
}
