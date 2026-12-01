import { drizzle } from "drizzle-orm/node-postgres"
import { AsyncLocalStorage } from "node:async_hooks"
import { Pool } from "pg"
import { env } from "../env"
import * as schema from "./schema"

if (env.IS_TEST && !env.DATABASE_URL_TEST) {
  throw new Error("DATABASE_URL_TEST is required when running in test mode")
}

const connectionString = env.IS_TEST ? env.DATABASE_URL_TEST : env.DATABASE_URL

const createDatabase = (url: string | undefined, max?: number) => {
  const pool = new Pool({ connectionString: url, max })

  return { pool, db: drizzle(pool, { schema }) }
}

type Database = ReturnType<typeof createDatabase>

// Node (local server, scripts, tests): one long-lived pool, opened on first use.
const node: { shared?: Database } = {}

// Cloudflare Workers cannot reuse a connection across requests, so each request
// gets its own pool (runWithDatabase), found here while it is being handled.
const requestDatabase = new AsyncLocalStorage<Database>()

const current = () => {
  const own = requestDatabase.getStore()

  if (own) {
    return own
  }

  node.shared ??= createDatabase(connectionString)

  return node.shared
}

// Stand-ins for the current database: every module keeps importing `db` and
// `pool` while the instance behind them changes per request on Workers. They
// also pass as the real instance to type checks (drizzle-seed, better-auth
// test it with instanceof).
const forward = <T extends object>(resolve: () => T) =>
  new Proxy({} as T, {
    getPrototypeOf: () => Object.getPrototypeOf(resolve()) as object | null,
    has: (_, property) => Reflect.has(resolve(), property),
    get(_, property): unknown {
      const target = resolve()
      const value: unknown = Reflect.get(target, property, target)

      return typeof value === "function"
        ? (value as (...args: unknown[]) => unknown).bind(target)
        : value
    },
  })

export const db = forward(() => current().db)

export const pool = forward(() => current().pool)

// Runs `handle` with a database of its own, closed once `handle` has finished
// (through `waitUntil`, so the response is not delayed).
export const runWithDatabase = async <T>(
  handle: () => Promise<T>,
  waitUntil: (promise: Promise<unknown>) => void,
) => {
  const own = createDatabase(connectionString, 3)

  try {
    return await requestDatabase.run(own, handle)
  } finally {
    waitUntil(own.pool.end())
  }
}
