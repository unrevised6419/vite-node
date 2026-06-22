import path from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  isRunnableDevEnvironment,
  type Connect,
  type Plugin,
  type ResolvedConfig,
} from 'vite'

const DEV_ENTRY = '/src/entry-server.ts'

type ServerModule = { handle: (url: string) => unknown }

function jsonHandler(load: () => Promise<ServerModule>): Connect.NextHandleFunction {
  return async (req, res, next) => {
    try {
      const { handle } = await load()
      const data = handle(req.url ?? '/')
      res.statusCode = 200
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(data, null, 2))
    } catch (e) {
      next(e as Error)
    }
  }
}

// Vite is build/dev-time only. Production runs the built bundle on plain Node
// (see src/server.ts) — no Vite. This plugin powers the Vite CLIs:
//   `vite`         -> configureServer        -> Environment API runner (source, HMR)
//   `vite build`   -> config().build         -> dist/server.js (self-contained)
//   `vite preview` -> configurePreviewServer -> Environment API runner (built bundle)
export function nodePoc(): Plugin {
  let resolved: ResolvedConfig

  return {
    name: 'node-poc',
    enforce: 'pre', // resolveId must run before Vite's own resolver

    config() {
      return {
        appType: 'custom', // pure backend, no HTML fallback
        build: {
          ssr: 'src/server.ts',
          outDir: 'dist',
        },
      }
    },

    configResolved(config) {
      resolved = config
    },

    // Keep workspace deps external in the BUILD only. Vite inlines linked
    // source packages (ssr.external doesn't override that), so force @poc/core
    // external via resolveId. dist/server.js then imports it at runtime from
    // node_modules instead of bundling it. Dev/preview still transform it.
    resolveId(id) {
      if (resolved?.command === 'build' && id === '@poc/core') {
        return { id, external: true }
      }
    },

    // DEV (`vite`): the dev server's `ssr` environment is a
    // RunnableDevEnvironment. Its `.runner` transforms source on demand (HMR).
    configureServer(server) {
      return () =>
        server.middlewares.use(
          jsonHandler(() => {
            const env = server.environments.ssr
            if (!isRunnableDevEnvironment(env)) {
              throw new Error('ssr environment is not runnable')
            }
            return env.runner.import(DEV_ENTRY) as Promise<ServerModule>
          }),
        )
    },

    // PREVIEW (`vite preview`): local test of the production build. A standalone
    // ModuleRunner imports the BUILT dist/server.js as an external module and
    // uses its exported `handle` (the bundle's own listen() is skipped — not
    // run as main). Same Environment API surface, against built output.
    async configurePreviewServer(server) {
      const { ModuleRunner, ESModulesEvaluator, createNodeImportMeta } =
        await import('vite/module-runner')
      const builtEntry = pathToFileURL(
        path.resolve(resolved.root, resolved.build.outDir, 'server.js'),
      ).href
      const runner = new ModuleRunner(
        {
          transport: {
            // Vite wraps calls as { data: { name } } and unwraps `.result`.
            async invoke(payload: unknown) {
              const name = (payload as { data?: { name?: string } })?.data?.name
              if (name === 'fetchModule') {
                return { result: { externalize: builtEntry, type: 'module' } }
              }
              return { result: [] }
            },
          },
          hmr: false, // no transport.connect in preview
          createImportMeta: createNodeImportMeta,
        },
        new ESModulesEvaluator(),
      )
      return () =>
        server.middlewares.use(
          jsonHandler(() => runner.import('/server.js') as Promise<ServerModule>),
        )
    },
  }
}
