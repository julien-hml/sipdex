import "dotenv/config"
import { eq } from "drizzle-orm"
import { auth } from "../src/auth"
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
import { seedCatalog } from "./catalog"
import { USER_SEED } from "./seed-data"

const clearData = async () => {
  await db.delete(tastings)
  await db.delete(drinkCountries)
  await db.delete(drinksTable)
  await db.delete(brandsTable)
  await db.delete(countriesTable)
  await db.delete(users)
}

const seedUsers = () =>
  Promise.all(
    USER_SEED.map(async ({ name, email, password, role }) => {
      await auth.api.signUpEmail({ body: { name, email, password } })

      const user = await db.query.users.findFirst({
        where: eq(users.email, email),
      })

      if (!user) {
        throw new Error(`User not found after sign-up: ${email}`)
      }

      if (role === "admin") {
        await db.update(users).set({ role }).where(eq(users.id, user.id))
      }

      return user.id
    }),
  )

const seedTastings = async (userIds: string[], drinkIds: string[]) => {
  // 3 tastings per user, offset so the two users overlap on one flavour.
  const values = userIds.flatMap((userId, userIndex) =>
    [0, 1, 2].map((offset) => ({
      userId,
      drinkId: drinkIds[(userIndex * 2 + offset) % drinkIds.length],
    })),
  )

  await db.insert(tastings).values(values)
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
