import { CupSoda } from "lucide-react"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { MainNav } from "@/components/layout/main-nav"
import { SettingsLink } from "@/components/layout/settings-link"

export const SiteHeader = () => {
  const t = useTranslations("nav")

  return (
    <header className="sticky top-0 z-40">
      <p className="bg-primary px-4 py-1.5 text-center text-xs font-medium tracking-wide text-primary-foreground">
        <span aria-hidden className="mr-2">
          ✦
        </span>
        {t("ticker")}
        <span aria-hidden className="ml-2">
          ✦
        </span>
      </p>
      <div className="border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/70">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 sm:px-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-full font-heading text-2xl font-bold tracking-tight italic outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span
              aria-hidden
              className="flex size-9 -rotate-12 items-center justify-center rounded-full bg-lime text-plum transition-transform group-hover:rotate-12"
            >
              <CupSoda className="size-5" />
            </span>
            Sipdex
          </Link>
          <MainNav />
          <SettingsLink />
        </div>
      </div>
    </header>
  )
}
