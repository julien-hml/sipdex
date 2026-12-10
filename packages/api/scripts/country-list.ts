// Every ISO 3166-1 country, with its English name: seeded by seed:catalog
// (catalog.ts) and seed:countries (seed-countries.ts). No env import, so
// seed-countries.ts runs with only DATABASE_URL.
import countryList from "i18n-iso-countries"
import enLocale from "i18n-iso-countries/langs/en.json" with { type: "json" }

countryList.registerLocale(enLocale)

export const COUNTRIES = Object.keys(countryList.getAlpha2Codes()).flatMap(
  (code) => {
    const name = countryList.getName(code, "en")

    return name ? [{ code, name }] : []
  },
)
