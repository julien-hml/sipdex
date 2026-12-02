import { createApp, runWithDatabase } from "@sipdex/api/server"
import type { ExecutionContext } from "hono"

const app = createApp()

// Cloudflare Worker (wrangler.jsonc): each request gets its own database
// connection, closed after the response. Locally, src/dev.ts serves the same
// app from a Node server with one shared pool.
export default {
  fetch: (request: Request, env: unknown, ctx: ExecutionContext) =>
    runWithDatabase(
      () => Promise.resolve(app.fetch(request, env, ctx)),
      (promise) => ctx.waitUntil(promise),
    ),
}
