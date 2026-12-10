import { uploadImage } from "../../storage"
import type { Image } from "../../types/images"
import { getBrand } from "../brands/get-brand"
import { filterCountriesByIds } from "../countries/filter-countries-by-ids"
import { failure, success } from "../result/result"
import { slugify } from "../slugify/slugify"
import { createDrink } from "./create-drink"
import { getDrink } from "./get-drink"
import { isDrinkExisting } from "./is-drink-existing"

export const addDrink = async ({
  flavour,
  brandId,
  countryCodes,
  image,
}: {
  flavour: string
  brandId: string
  countryCodes: string[]
  image: Image
}) => {
  const brand = await getBrand(brandId)

  if (!brand) {
    return failure("badRequest", "Brand not found")
  }

  const slug = slugify(flavour)

  if (await isDrinkExisting(brandId, slug)) {
    return failure("conflict", "Flavour already exists for this brand")
  }

  const existingCountriesIds = await filterCountriesByIds(countryCodes)

  if (existingCountriesIds.length === 0) {
    return failure("badRequest", "No valid country IDs provided")
  }

  const imageKey = await uploadImage({
    image,
    folder: brand.slug,
    name: slug,
  })

  const { id } = await createDrink({
    flavour,
    slug,
    imageKey,
    brandId,
    countryIds: existingCountriesIds.map((c) => c.id),
  })

  return success(await getDrink(id))
}
