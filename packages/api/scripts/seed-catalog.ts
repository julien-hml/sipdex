// `pnpm seed:catalog`: adds the catalog (catalog-data.ts) to DATABASE_URL and
// its placeholder images to S3_*, keeping what's there. Production runs it
// through the "Seed catalog" workflow.
import "dotenv/config"
import { pool } from "../src/db"
import { logger } from "../src/lib/logger/logger"
import { seedCatalog } from "./catalog"

try {
  const result = await seedCatalog()
  logger.info(
    `✅ ${result.countries} countries, ${result.brands} brands, ${result.drinkIds.length} drinks`,
  )
} finally {
  await pool.end()
}
