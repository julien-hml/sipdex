import { zValidator } from "@hono/zod-validator"
import { Hono } from "hono"
import { isAuthorized } from "../handlers/is-authorized"
import { addCountry } from "../lib/countries/add-country"
import { getCountries } from "../lib/countries/get-countries"
import { HTTP_CREATED_STATUS } from "../lib/http/constants"
import { createCountrySchema } from "../schemas/countries"
import type { AppEnv } from "../types/http"

export const countriesRoutes = new Hono<AppEnv>()
  .get("/", async ({ var: { send } }) => {
    const countries = await getCountries()

    return send(countries)
  })
  .post(
    "/",
    ...isAuthorized({ countries: ["create"] }),
    zValidator("json", createCountrySchema),
    async ({ req, var: { send, fail } }) => {
      const { name } = req.valid("json")

      const result = await addCountry(name)

      if (!result.ok) {
        return fail(result.error, result.message)
      }

      return send(result.data, {}, HTTP_CREATED_STATUS)
    },
  )
