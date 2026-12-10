"use client"

import { useLocale, useTranslations } from "next-intl"
import Image from "next/image"
import { getCountryName } from "@/lib/country-name"

type CountryListProps = {
  countries: { code: string }[]
}

const FLAG_WIDTH = 36
const FLAG_HEIGHT = 24

export const CountryList = ({ countries }: CountryListProps) => {
  const t = useTranslations("drinkDetail")
  const locale = useLocale()

  return (
    <section className="flex w-full flex-col gap-3" aria-labelledby="countries">
      <h2
        id="countries"
        className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
      >
        {t("countries", { count: countries.length })}
      </h2>
      <ul className="flex flex-wrap gap-2">
        {countries.map(({ code }) => (
          <li
            key={code}
            className="flex items-center gap-2 rounded-full bg-card py-1.5 pr-4 pl-1.5 ring-1 ring-border"
          >
            <Image
              src={`/flags/${code.toUpperCase()}`}
              alt=""
              width={FLAG_WIDTH}
              height={FLAG_HEIGHT}
              className="aspect-square size-7 shrink-0 rounded-full object-cover ring-1 ring-foreground/10"
            />
            <span className="min-w-0 text-sm font-medium leading-snug">
              {getCountryName(code, locale)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
