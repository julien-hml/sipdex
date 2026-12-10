// Each drink gets one of the flavour colours, picked from its id so it never
// changes between visits or between the list and the detail page.
const TONES = [
  "bg-tile-pink",
  "bg-tile-blue",
  "bg-tile-yellow",
  "bg-tile-lilac",
  "bg-tile-lime",
  "bg-tile-orange",
] as const

const MODULUS = 2 ** 31

export const flavourTone = (id: string) => {
  let hash = 0
  for (const char of id) {
    hash = (hash * 31 + char.charCodeAt(0)) % MODULUS
  }

  return TONES[hash % TONES.length]
}
