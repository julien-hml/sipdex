// Adds the seed accounts (admin@sipdex.io and user@sipdex.io, see
// seed-data.ts) and a few tastings to an existing database, keeping its
// catalog. Run on every new PR preview database (.github/workflows/preview.yml)
// so reviewers can sign in. Safe to re-run: existing accounts are kept.
import "dotenv/config"
import { db, pool } from "../src/db"
import { drinks } from "../src/db/schema"
import { logger } from "../src/lib/logger/logger"
import { seedTastings, seedUsers } from "./accounts"

try {
  const userIds = await seedUsers()
  const drinkIds = (
    await db.select({ id: drinks.id }).from(drinks).orderBy(drinks.flavour)
  ).map(({ id }) => id)
  await seedTastings(userIds, drinkIds)

  logger.info("✅ Seed accounts ready")
  logger.info("   Admin: admin@sipdex.io / Password123!")
  logger.info("   User:  user@sipdex.io / Password123!")
} finally {
  await pool.end()
}
