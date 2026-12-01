import { sql } from "drizzle-orm"
import { pinoLogger } from "hono-pino"
import { cors } from "hono/cors"
import { auth } from "./auth"
import { env } from "./env"
import { contextVariables, fail, send } from "./lib/http/context"
import { factory } from "./lib/http/factory"
import { logger } from "./lib/logger/logger"
import { brandsRoutes } from "./routes/brands"
import { countriesRoutes } from "./routes/countries"
import { drinksRoutes } from "./routes/drinks"
import { tastingsRoutes } from "./routes/tastings"

export const createApp = () => {
  const app = factory.createApp().basePath("/api")

  app.use(
    "*",
    pinoLogger({ pino: logger }),
    cors({
      origin: env.TRUSTED_ORIGINS,
      credentials: true,
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    }),
    (ctx, next) => {
      Object.entries(contextVariables).forEach(([name, value]) => {
        ctx.set(name as never, value as never)
      })
      ctx.set("send", send(ctx))
      ctx.set("fail", fail(ctx))

      return next()
    },
  )

  app.on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw))

  // Deploy smoke test (.github/workflows): the API is up and reaches its
  // database.
  app.get("/health", async ({ var: { db, send: cSend } }) => {
    await db.execute(sql`select 1`)

    return cSend({ status: "ok" })
  })

  const routes = app
    .route("/drinks", drinksRoutes)
    .route("/brands", brandsRoutes)
    .route("/countries", countriesRoutes)
    .route("/", tastingsRoutes)

  app.onError((err, { var: { fail: cFail, logger: cLogger } }) => {
    cLogger.error({ err }, "Unhandled error")

    return cFail("internalError")
  })

  app.notFound(({ var: { fail: cFail } }) => cFail("notFound"))

  return routes
}

export type AppType = ReturnType<typeof createApp>
