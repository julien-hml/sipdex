import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { getBrands } from "../../lib/brands/get-brands"
import { getCountries } from "../../lib/countries/get-countries"
import { listDrinks } from "../../lib/drinks/list-drinks"
import { toolResult } from "./results"

const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const

export const registerListTools = (server: McpServer) => {
  server.registerTool(
    "list_brands",
    {
      title: "List brands",
      description:
        "Lists every brand with its id. Use it to find the brandId of a new drink, or to check that a brand does not exist yet.",
      annotations: READ_ONLY,
    },
    async () => toolResult(await getBrands()),
  )

  server.registerTool(
    "list_countries",
    {
      title: "List countries",
      description:
        "Lists the countries drinks can be sold in, with their ISO 3166-1 alpha-2 code. A new drink takes these codes.",
      annotations: READ_ONLY,
    },
    async () => {
      const countries = await getCountries()

      return toolResult(countries.map(({ name, code }) => ({ name, code })))
    },
  )

  server.registerTool(
    "list_drinks",
    {
      title: "List drinks",
      description:
        "Lists every drink (flavour, brand, countries). Use it to check that a drink does not exist yet.",
      annotations: READ_ONLY,
    },
    async () => {
      const drinks = await listDrinks()

      return toolResult(
        drinks.map(({ id, flavour, brand, countries }) => ({
          id,
          flavour,
          brand: brand.name,
          countries: countries.map((country) => country.code),
        })),
      )
    },
  )
}
