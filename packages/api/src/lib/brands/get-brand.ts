import { eq } from "drizzle-orm"
import { db } from "../../db"
import { brands } from "../../db/schema"

// Core select rather than `db.query`: some type checks lose the relational
// query's column types (`slug` came out as `unknown`); this one types them
// straight from the table.
export const getBrand = async (
  id: string,
): Promise<{ id: string; slug: string } | null> => {
  const rows = await db
    .select({ id: brands.id, slug: brands.slug })
    .from(brands)
    .where(eq(brands.id, id))
    .limit(1)

  return rows.at(0) ?? null
}
