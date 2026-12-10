// Adds the seed accounts (admin@sipdex.io and user@sipdex.io, see
// seed-data.ts) and a few tastings to an existing database, keeping its
// catalog. Run once on the Neon `preview` branch (scripts/setup-deploy.sh):
// every PR database is a copy of it. Safe to re-run: existing accounts are
// kept.
//
//   DATABASE_URL=<preview branch> pnpm --filter @sipdex/api db:seed-accounts
import "dotenv/config"

// The API's env schema also requires storage and auth settings that seeding
// accounts never uses (passwords are hashed without the auth secret). Fill
// them with placeholders when unset so only DATABASE_URL is needed.
const PLACEHOLDERS = {
  BETTER_AUTH_SECRET: "seed-accounts-placeholder-secret",
  MOBILE_ORIGIN: "mobile://",
  S3_URL: "https://s3.invalid",
  S3_BUCKET_NAME: "unused",
  S3_ACCESS_KEY_ID: "unused",
  S3_SECRET_ACCESS_KEY: "unused",
  S3_PUBLIC_URL: "https://s3.invalid/",
}

for (const [key, value] of Object.entries(PLACEHOLDERS)) {
  process.env[key] ??= value
}

// Imported after the placeholders: these modules read the env when loaded.
const { db, pool } = await import("../src/db")
const { drinks } = await import("../src/db/schema")
const { logger } = await import("../src/lib/logger/logger")
const { seedTastings, seedUsers } = await import("./accounts")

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
