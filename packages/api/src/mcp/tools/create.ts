import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"
import { addBrand } from "../../lib/brands/add-brand"
import { addCountry } from "../../lib/countries/add-country"
import { addDrink } from "../../lib/drinks/add-drink"
import { fetchImage } from "../../lib/images/fetch-image"
import { slugify } from "../../lib/slugify/slugify"
import { fromResult, toolError } from "./results"

const CREATE = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
} as const

const imageUrl = z.url()

export const registerCreateTools = (server: McpServer) => {
  server.registerTool(
    "create_country",
    {
      title: "Create a country",
      description:
        "Adds a country. The name (or ISO code) must be a real country; it is stored under its English name and ISO code.",
      inputSchema: {
        name: z
          .string()
          .trim()
          .min(1)
          .describe('Country name or ISO code, e.g. "France" or "FR".'),
      },
      annotations: CREATE,
    },
    async ({ name }) => fromResult(await addCountry(name)),
  )

  server.registerTool(
    "create_brand",
    {
      title: "Create a brand",
      description: "Adds a brand with its logo.",
      inputSchema: {
        name: z.string().trim().min(1).describe("Brand name."),
        imageUrl: imageUrl.describe(
          "Public http(s) URL of the brand logo: PNG or JPEG, at most 5 MB. The server downloads it.",
        ),
      },
      annotations: CREATE,
    },
    async ({ name, imageUrl: url }) => {
      const image = await fetchImage(url, slugify(name))

      if (!image.ok) {
        return toolError(image.message)
      }

      return fromResult(await addBrand({ name, image: image.data }))
    },
  )

  server.registerTool(
    "create_drink",
    {
      title: "Create a drink",
      description:
        "Adds a drink (a flavour of a brand) with its picture and the countries it is sold in. Get brandId from list_brands and country codes from list_countries; create missing ones first.",
      inputSchema: {
        flavour: z.string().trim().min(1).describe("Flavour name, e.g. Grape."),
        brandId: z.uuid().describe("Id of the brand, from list_brands."),
        countryCodes: z
          .array(z.string().trim().toUpperCase())
          .min(1)
          .describe(
            "ISO 3166-1 alpha-2 codes of the countries, from list_countries.",
          ),
        imageUrl: imageUrl.describe(
          "Public http(s) URL of the drink picture: PNG or JPEG, at most 5 MB. The server downloads it.",
        ),
      },
      annotations: CREATE,
    },
    async ({ flavour, brandId, countryCodes, imageUrl: url }) => {
      const image = await fetchImage(url, slugify(flavour))

      if (!image.ok) {
        return toolError(image.message)
      }

      return fromResult(
        await addDrink({ flavour, brandId, countryCodes, image: image.data }),
      )
    },
  )
}
