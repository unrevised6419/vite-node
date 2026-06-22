import { renderMessage } from './message.ts'

export interface Result {
  message: string
  url: string
  generatedAt: string
}

// The actual request logic. The server package re-exports this as its
// environment entry point.
export function handle(url: string): Result {
  return {
    message: renderMessage(),
    url,
    generatedAt: new Date().toISOString(),
  }
}
