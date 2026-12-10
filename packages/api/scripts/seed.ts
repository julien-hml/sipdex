import "dotenv/config"
import { db, pool } from "../src/db"
import {
  brands as brandsTable,
  countries as countriesTable,
  drinkCountries,
  drinks as drinksTable,
  tastings,
  users,
} from "../src/db/schema"
import { logger } from "../src/lib/logger/logger"
import { seedTastings, seedUsers } from "./accounts"
import { seedCatalog } from "./catalog"

const clearData = async () => {
  await db.delete(tastings)
  await db.delete(drinkCountries)
  await db.delete(drinksTable)
  await db.delete(brandsTable)
  await db.delete(countriesTable)
  await db.delete(users)
}

const main = async () => {
  logger.info("🧹 Clearing existing data...")
  await clearData()

  logger.info("🌍 Seeding countries, brands and drinks...")
  const { drinkIds } = await seedCatalog()

  logger.info("👤 Seeding users (1 admin, 1 default)...")
  const userIds = await seedUsers()

  logger.info("😋 Seeding tastings...")
  await seedTastings(userIds, drinkIds)

  logger.info("✅ Seed complete")
  logger.info("   Admin: admin@sipdex.io / Password123!")
  logger.info("   User:  user@sipdex.io / Password123!")

  await pool.end()
}

main().catch((err: unknown) => {
  logger.error({ err }, "Seed failed")
  process.exit(1)
})
