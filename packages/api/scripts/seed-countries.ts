// Adds the seed's countries to DATABASE_URL, keeping every existing row:
// countries already there (same name) are skipped. Needs only DATABASE_URL,
// so it can run against production (scripts/seed-countries.sh).
import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import { countries } from "../src/db/schema"
import { resolveCountry } from "../src/lib/countries/resolve-country"
import { logger } from "../src/lib/logger/logger"
import { COUNTRY_INPUTS } from "./seed-data"

const { DATABASE_URL } = process.env

if (!DATABASE_URL) {
  throw new Error("DATABASE_URL is required")
}

const values = COUNTRY_INPUTS.map((input) => {
  const resolved = resolveCountry(input)

  if (!resolved) {
    throw new Error(`Could not resolve country "${input}"`)
  }

  return resolved
})

const pool = new Pool({ connectionString: DATABASE_URL })

try {
  const rows = await drizzle(pool)
    .insert(countries)
    .values(values)
    .onConflictDoNothing({ target: countries.name })
    .returning({ name: countries.name })

  logger.info(
    `countries: ${rows.length} added, ${values.length - rows.length} already there`,
  )
} finally {
  await pool.end()
}
