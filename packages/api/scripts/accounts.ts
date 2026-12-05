// The seed accounts (one admin, one user) and their tastings. Shared by
// seed.ts, which starts from an empty database, and seed-accounts.ts, which
// adds them to an existing catalog: both steps skip what already exists.
import { eq } from "drizzle-orm"
import { auth } from "../src/auth"
import { db } from "../src/db"
import { tastings, users } from "../src/db/schema"
import { USER_SEED } from "./seed-data"

const TASTINGS_PER_USER = 3

export const seedUsers = () =>
  Promise.all(
    USER_SEED.map(async ({ name, email, password, role }) => {
      const existing = await db.query.users.findFirst({
        where: eq(users.email, email),
      })

      if (existing) {
        return existing.id
      }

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

export const seedTastings = async (userIds: string[], drinkIds: string[]) => {
  if (drinkIds.length === 0) {
    return
  }

  // 3 tastings per user, offset so the two users overlap on one flavour.
  const values = userIds.flatMap((userId, userIndex) =>
    Array.from({ length: TASTINGS_PER_USER }, (_, offset) => ({
      userId,
      drinkId: drinkIds[(userIndex * 2 + offset) % drinkIds.length],
    })),
  )

  await db.insert(tastings).values(values).onConflictDoNothing()
}
