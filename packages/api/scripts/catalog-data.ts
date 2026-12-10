// The catalog seeded by `pnpm seed:catalog` (production) and `pnpm seed`
// (local). Every ISO 3166 country is seeded too (catalog.ts). `color` is the
// placeholder image's color, until a real image is uploaded under the same key.

export const BRANDS = [
  { name: "7UP", color: "#1a9b3c" },
  { name: "Aquarius", color: "#1d6fc4" },
  { name: "Brisk", color: "#f2c418" },
  { name: "Coca-Cola", color: "#e41e2b" },
  { name: "Dr Pepper", color: "#6d1a36" },
  { name: "Fanta", color: "#f7941d" },
  { name: "Fuze Tea", color: "#5fb14a" },
  { name: "Lipton", color: "#ffd200" },
  { name: "Monster", color: "#1f1f1f" },
  { name: "Mountain Dew", color: "#5b9f2a" },
  { name: "Nestea", color: "#c8102e" },
  { name: "Pepsi", color: "#004b93" },
  { name: "Red Bull", color: "#0c2340" },
  { name: "Trina", color: "#ff7f00" },
] as const

type BrandName = (typeof BRANDS)[number]["name"]

// Country codes are ISO 3166-1 alpha-2: where the can is sold.
export const DRINKS: {
  brand: BrandName
  flavour: string
  countryCodes: string[]
}[] = [
  { brand: "Fanta", flavour: "Pear", countryCodes: ["GB"] },
  { brand: "Fanta", flavour: "Fruit du Dragon", countryCodes: ["FR"] },
  { brand: "Fanta", flavour: "Kem Trái Cây", countryCodes: ["VN"] },
  { brand: "Fanta", flavour: "Hương Xá Xị", countryCodes: ["VN"] },
  { brand: "Fanta", flavour: "Guaraná", countryCodes: ["BR"] },
  { brand: "Fanta", flavour: "Maracujá", countryCodes: ["BR"] },
  { brand: "Fanta", flavour: "Uva", countryCodes: ["BR"] },
  { brand: "Fanta", flavour: "Pineapple Grapefruit", countryCodes: ["GB"] },
  { brand: "Fanta", flavour: "Banana Chocolate", countryCodes: ["GB"] },
  { brand: "Fanta", flavour: "Berry Punch", countryCodes: ["GB"] },
  {
    brand: "Fanta",
    flavour: "Cerise Éclatante Pomme Cerise",
    countryCodes: ["FR"],
  },
  { brand: "Fanta", flavour: "Fraise", countryCodes: ["FR"] },
  { brand: "Fanta", flavour: "Ghost Face Punch", countryCodes: ["US"] },
  { brand: "7UP", flavour: "Pink Zero Açúcar", countryCodes: ["PT"] },
  { brand: "7UP", flavour: "Mandarin Orange", countryCodes: ["GB"] },
  { brand: "Monster", flavour: "Tea + Wild Berry", countryCodes: ["DE"] },
  { brand: "Monster", flavour: "Ultra Fantasy Ruby Red", countryCodes: ["FR"] },
  { brand: "Monster", flavour: "Ultra Violet", countryCodes: ["US"] },
  { brand: "Lipton", flavour: "Ice Tea Laranja & Manga", countryCodes: ["PT"] },
  { brand: "Nestea", flavour: "Frutos Rojos con Açaí", countryCodes: ["ES"] },
  { brand: "Nestea", flavour: "Maracuyá", countryCodes: ["ES"] },
  { brand: "Fuze Tea", flavour: "Maracuyá", countryCodes: ["ES"] },
  { brand: "Aquarius", flavour: "Manzana Kiwi", countryCodes: ["ES"] },
  { brand: "Aquarius", flavour: "Melocotón Rojo", countryCodes: ["ES"] },
  { brand: "Trina", flavour: "Manzana", countryCodes: ["ES"] },
  { brand: "Red Bull", flavour: "Maracujá Banana", countryCodes: ["PT"] },
  { brand: "Red Bull", flavour: "Mûre Givrée Vanille", countryCodes: ["FR"] },
  { brand: "Red Bull", flavour: "Juneberry", countryCodes: ["FR"] },
  { brand: "Dr Pepper", flavour: "Blackberry", countryCodes: ["US"] },
  { brand: "Mountain Dew", flavour: "Cerise", countryCodes: ["FR"] },
  { brand: "Pepsi", flavour: "Pain d'Épices", countryCodes: ["FR"] },
  { brand: "Brisk", flavour: "Ice Tea Citron", countryCodes: ["FR"] },
]
