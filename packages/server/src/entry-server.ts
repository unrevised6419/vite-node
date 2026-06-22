// The "server" environment entry point. Loaded by a ModuleRunner in BOTH modes:
//   dev  -> runner transforms this + @poc/core source on demand (HMR)
//   prod -> runner imports the built bundle (dist/entry-server.js)
// Thin adapter: the real logic lives in @poc/core.
export { handle } from '@poc/core'
export type { Result } from '@poc/core'
