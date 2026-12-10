import { zValidator } from "@hono/zod-validator"
import { Hono } from "hono"
import { isAuthorized } from "../handlers/is-authorized"
import { addDrink } from "../lib/drinks/add-drink"
import { getDrink } from "../lib/drinks/get-drink"
import { listDrinks } from "../lib/drinks/list-drinks"
import { HTTP_CREATED_STATUS } from "../lib/http/constants"
import { optionalAuth } from "../middleware/auth"
import { idParamSchema } from "../schemas/common"
import { createDrinkSchema } from "../schemas/drinks"
import type { AppEnv } from "../types/http"

export const drinksRoutes = new Hono<AppEnv>()
  .get("/", optionalAuth, async ({ var: { send, user } }) =>
    send(await listDrinks(user?.id)),
  )
  .get(
    "/:id",
    optionalAuth,
    zValidator("param", idParamSchema),
    async ({ req, var: { send, fail, user } }) => {
      const { id } = req.valid("param")

      const result = await getDrink(id, user?.id)

      if (!result) {
        return fail("notFound", "Drink not found")
      }

      return send(result)
    },
  )
  .post(
    "/",
    ...isAuthorized({ drinks: ["create"] }),
    zValidator("form", createDrinkSchema),
    async ({ req, var: { send, fail } }) => {
      const result = await addDrink(req.valid("form"))

      if (!result.ok) {
        return fail(result.error, result.message)
      }

      return send(result.data, {}, HTTP_CREATED_STATUS)
    },
  )
