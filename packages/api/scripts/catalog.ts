import { HeadObjectCommand } from "@aws-sdk/client-s3"
import countryList from "i18n-iso-countries"
import enLocale from "i18n-iso-countries/langs/en.json" with { type: "json" }
import { crc32, deflateSync } from "node:zlib"
import { db } from "../src/db"
import { brands, countries, drinkCountries, drinks } from "../src/db/schema"
import { env } from "../src/env"
import { slugify } from "../src/lib/slugify/slugify"
import { s3 } from "../src/lib/storage/s3"
import { uploadImage } from "../src/storage"
import { BRANDS, DRINKS } from "./catalog-data"

countryList.registerLocale(enLocale)

const SIZE = 512

// A SIZE×SIZE PNG of one color (#rrggbb): the image of a seeded brand or
// drink until a real one is uploaded under the same key.
const placeholder = (color: string) => {
  const rgb = Buffer.from(color.slice(1), "hex")
  const row = Buffer.concat([
    Buffer.from([0]),
    ...Array.from({ length: SIZE }, () => rgb),
  ])
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const length = Buffer.alloc(4)
    const crc = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    crc.writeUInt32BE(crc32(body))

    return Buffer.concat([length, body, crc])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(SIZE, 0)
  header.writeUInt32BE(SIZE, 4)
  header.set([8, 2, 0, 0, 0], 8)
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk(
      "IDAT",
      deflateSync(Buffer.concat(Array.from({ length: SIZE }, () => row))),
    ),
    chunk("IEND", Buffer.alloc(0)),
  ])

  return new File([png], "placeholder.png", { type: "image/png" })
}

const exists = async (key: string) => {
  try {
    await s3.send(
      new HeadObjectCommand({ Bucket: env.S3_BUCKET_NAME, Key: key }),
    )

    return true
  } catch {
    return false
  }
}

// Uploads the placeholder unless an image is already stored under the key.
const ensureImage = async (folder: string, name: string, color: string) => {
  const key = `${folder}/${name}`

  if (!(await exists(key))) {
    await uploadImage({ image: placeholder(color), folder, name })
  }

  return key
}

const seedCountries = async () => {
  await db
    .insert(countries)
    .values(
      Object.keys(countryList.getAlpha2Codes()).flatMap((code) => {
        const name = countryList.getName(code, "en")

        return name ? [{ code, name }] : []
      }),
    )
    .onConflictDoNothing()

  const rows = await db.select().from(countries)

  return new Map(rows.map((row) => [row.code, row.id]))
}

const seedBrands = async () => {
  const values = await Promise.all(
    BRANDS.map(async ({ name, color }) => {
      const slug = slugify(name)

      return { name, slug, logoKey: await ensureImage("brands", slug, color) }
    }),
  )

  await db.insert(brands).values(values).onConflictDoNothing()

  const rows = await db.select().from(brands)

  return new Map(rows.map((row) => [row.name, row]))
}

const seedDrinks = async (
  countryIdByCode: Map<string, string>,
  brandByName: Awaited<ReturnType<typeof seedBrands>>,
) => {
  const colorByBrand = new Map<string, string>(
    BRANDS.map(({ name, color }) => [name, color]),
  )
  const values = await Promise.all(
    DRINKS.map(async ({ brand, flavour }) => {
      const seededBrand = brandByName.get(brand)

      if (!seededBrand) {
        throw new Error(`Missing seeded brand "${brand}"`)
      }

      const slug = slugify(flavour)

      return {
        flavour,
        slug,
        brandId: seededBrand.id,
        imageKey: await ensureImage(
          seededBrand.slug,
          slug,
          colorByBrand.get(brand) ?? "#888888",
        ),
      }
    }),
  )

  await db.insert(drinks).values(values).onConflictDoNothing()

  const rows = await db.select().from(drinks)
  const drinkId = new Map(
    rows.map((row) => [`${row.brandId}/${row.slug}`, row.id]),
  )
  const links = DRINKS.flatMap(({ countryCodes }, index) => {
    const id = drinkId.get(`${values[index].brandId}/${values[index].slug}`)

    return countryCodes.map((code) => {
      const countryId = countryIdByCode.get(code)

      if (!id || !countryId) {
        throw new Error(`Missing drink or country "${code}"`)
      }

      return { drinkId: id, countryId }
    })
  })

  await db.insert(drinkCountries).values(links).onConflictDoNothing()

  return rows.map((row) => row.id)
}

// Adds every country, brand and drink of the catalog that is missing, and
// keeps the rest (and their images) as they are: safe to run on production.
export const seedCatalog = async () => {
  const countryIdByCode = await seedCountries()
  const brandByName = await seedBrands()
  const drinkIds = await seedDrinks(countryIdByCode, brandByName)

  return { countries: countryIdByCode.size, brands: brandByName.size, drinkIds }
}
