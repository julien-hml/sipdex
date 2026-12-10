import { zValidator } from "@hono/zod-validator"
import { Hono } from "hono"
import { isAuthorized } from "../handlers/is-authorized"
import { addBrand } from "../lib/brands/add-brand"
import { getBrands } from "../lib/brands/get-brands"
import { HTTP_CREATED_STATUS } from "../lib/http/constants"
import { createBrandSchema } from "../schemas/brands"
import type { AppEnv } from "../types/http"

export const brandsRoutes = new Hono<AppEnv>()
  .get("/", async ({ var: { send } }) => send(await getBrands()))
  .post(
    "/",
    ...isAuthorized({ brands: ["create"] }),
    zValidator("form", createBrandSchema),
    async ({ req, var: { send, fail } }) => {
      const result = await addBrand(req.valid("form"))

      if (!result.ok) {
        return fail(result.error, result.message)
      }

      return send(result.data, {}, HTTP_CREATED_STATUS)
    },
  )
