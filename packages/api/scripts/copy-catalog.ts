// Copies the catalog (countries, brands, drinks and their countries) from
// SOURCE_DATABASE_URL into DATABASE_URL, which must already be migrated.
// Users, sessions and tastings are left out: used to fill the Neon `preview`
// branch PR previews are copied from (scripts/setup-previews.sh).
import "dotenv/config"
import { Client } from "pg"
import { logger } from "../src/lib/logger/logger"

// Parents before children, for the foreign keys.
const TABLES = ["countries", "brands", "drinks", "drink_countries"]

const { SOURCE_DATABASE_URL, DATABASE_URL } = process.env

if (!SOURCE_DATABASE_URL || !DATABASE_URL) {
  throw new Error("SOURCE_DATABASE_URL and DATABASE_URL are required")
}

const source = new Client({ connectionString: SOURCE_DATABASE_URL })
const target = new Client({ connectionString: DATABASE_URL })

await source.connect()
await target.connect()

try {
  await target.query("BEGIN")
  await target.query(`TRUNCATE ${TABLES.join(", ")} CASCADE`)

  for (const table of TABLES) {
    // eslint-disable-next-line no-await-in-loop
    const { rows } = await source.query<{ data: unknown[] }>(
      `SELECT coalesce(json_agg(t), '[]') AS data FROM ${table} t`,
    )
    // Rebuilds each row with the target's column types.
    // eslint-disable-next-line no-await-in-loop
    const { rowCount } = await target.query(
      `INSERT INTO ${table} SELECT * FROM json_populate_recordset(null::${table}, $1)`,
      [JSON.stringify(rows[0].data)],
    )
    logger.info(`${table}: ${rowCount} rows`)
  }

  await target.query("COMMIT")
} catch (error) {
  await target.query("ROLLBACK")
  throw error
} finally {
  await source.end()
  await target.end()
}
