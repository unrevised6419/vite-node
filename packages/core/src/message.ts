// Pure domain logic. No Vite, no HTTP — lives in @poc/core, consumed by the
// server package's entry-server.
export function renderMessage(): string {
  return 'Hello from @poc/core via the Vite Environment API ModuleRunner.'
}
