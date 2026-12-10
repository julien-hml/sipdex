import { cn } from "cn"
import { useTranslations } from "next-intl"
import Image from "next/image"
import Link from "next/link"
import { CountryFlag } from "@/components/drinks/country-flag"
import { TasteButton } from "@/components/drinks/taste-button"
import { flavourTone } from "@/lib/flavour-tone"

type Country = { name: string; code: string }

type Brand = { id: string; name: string; logoUrl: string }

type DrinkCardProps = {
  id: string
  flavour: string
  imageUrl: string
  brand: Brand
  countries: Country[]
  tasted: boolean | null
}

const MAX_COUNTRIES_DISPLAYED = 2
const IMAGE_SIZE = 192

// A bright flavour tile with the can in the middle and a white label below,
// like a shelf of drinks.
export const DrinkCard = ({
  id,
  flavour,
  imageUrl,
  brand,
  countries,
  tasted,
}: DrinkCardProps) => {
  const t = useTranslations("drink")
  const firstCountries = countries.slice(0, MAX_COUNTRIES_DISPLAYED)
  const hiddenCount = countries.length - firstCountries.length

  return (
    <article
      className={cn(
        "group/drink relative flex aspect-4/5 flex-col overflow-hidden rounded-3xl p-3 text-plum transition-transform duration-300 hover:-translate-y-1",
        flavourTone(id),
      )}
    >
      <div className="flex items-start justify-between gap-2">
        {firstCountries.length > 0 ? (
          <div className="flex items-center gap-1.5 rounded-full bg-white/85 px-2 py-1.5">
            {firstCountries.map((country) => (
              <CountryFlag key={country.code} code={country.code} />
            ))}
            {hiddenCount > 0 && (
              <span className="text-xs font-semibold">
                {t("moreCountries", { count: hiddenCount })}
              </span>
            )}
          </div>
        ) : (
          <span />
        )}
        <TasteButton
          id={id}
          tasted={tasted}
          className="rounded-full bg-white/85 text-plum hover:bg-white hover:text-plum aria-pressed:bg-plum aria-pressed:text-lime"
        />
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center p-2">
        <Image
          src={imageUrl}
          alt=""
          width={IMAGE_SIZE}
          height={IMAGE_SIZE}
          className="max-h-full w-auto object-contain drop-shadow-[0_14px_18px_rgb(0_0_0/0.22)] transition-transform duration-300 group-hover/drink:scale-105 group-hover/drink:-rotate-3"
        />
      </div>
      <div className="rounded-2xl bg-white px-4 py-3 text-center">
        {/* The link covers the whole tile; flags and the taste button sit above it. */}
        <Link
          href={`/drinks/${id}`}
          className="block truncate font-heading text-lg leading-tight font-semibold after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:ring-4 focus-visible:after:ring-plum/60"
        >
          {flavour}
        </Link>
        <p className="truncate text-xs font-semibold tracking-wider text-plum/60 uppercase">
          {brand.name}
        </p>
      </div>
    </article>
  )
}
