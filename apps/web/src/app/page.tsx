import { useTranslations } from "next-intl"
import { Tape } from "@/components/brand/tape"
import { DrinkList } from "@/components/drinks/drink-list"

const HomePage = () => {
  const t = useTranslations("home")

  return (
    <div className="flex flex-col gap-12">
      <section className="relative flex flex-col items-center gap-5 pt-6 text-center sm:pt-10">
        <span className="rounded-full bg-secondary px-3.5 py-1 text-xs font-semibold tracking-wider text-secondary-foreground uppercase">
          {t("kicker")}
        </span>
        <h1 className="font-heading text-7xl leading-[0.9] font-semibold tracking-tight sm:text-8xl md:text-9xl">
          {t("title")}
          <span aria-hidden className="text-tile-pink">
            .
          </span>
        </h1>
        <p className="max-w-xl text-lg text-balance text-muted-foreground">
          {t("subtitle")}
        </p>
        <span
          aria-hidden
          className="absolute top-8 left-[8%] hidden size-14 rotate-12 rounded-2xl bg-tile-yellow md:block"
        />
        <span
          aria-hidden
          className="absolute top-24 right-[10%] hidden size-10 -rotate-6 rounded-full bg-tile-blue md:block"
        />
        <span
          aria-hidden
          className="absolute bottom-2 left-[16%] hidden size-6 rounded-full bg-tile-lilac md:block"
        />
      </section>
      <Tape
        text={t("tape")}
        className="-mx-4 -rotate-2 sm:-mx-6 lg:mx-[calc(50%-50vw)]"
      />
      <DrinkList />
    </div>
  )
}

export default HomePage
