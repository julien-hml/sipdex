import { uploadImage } from "../../storage"
import type { Image } from "../../types/images"
import { failure, success } from "../result/result"
import { slugify } from "../slugify/slugify"
import { SQL_ERROR_CODES } from "../sql/constants"
import { getSqlErrorCode } from "../sql/get-sql-error-code"
import { brandExists } from "./brand-exists"
import { createBrand } from "./create-brand"

const IMAGE_BRAND_FOLDER = "brands"

export const addBrand = async ({
  name,
  image,
}: {
  name: string
  image: Image
}) => {
  const slug = slugify(name)

  if (await brandExists(slug)) {
    return failure("conflict", `Brand "${name}" already exists`)
  }

  const logoKey = await uploadImage({
    image,
    folder: IMAGE_BRAND_FOLDER,
    name: slug,
  })

  try {
    return success(await createBrand({ name, slug, logoKey }))
  } catch (err) {
    if (getSqlErrorCode(err) === SQL_ERROR_CODES.UNIQUE_VIOLATION) {
      return failure("conflict", `Brand "${name}" already exists`)
    }

    throw err
  }
}
