import { serve } from "@hono/node-server"
import { createApp, env, logger } from "@sipdex/api/server"

serve({ fetch: createApp().fetch, port: env.PORT }, (info) => {
  logger.info(`🚀 sipdex-backend listening on http://localhost:${info.port}`)
})
