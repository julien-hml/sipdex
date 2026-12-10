"use client"

import { cn } from "cn"
import { ArrowLeft } from "lucide-react"
import { useTranslations } from "next-intl"
import Image from "next/image"
import Link from "next/link"
import { useEffect } from "react"
import { CountryList } from "@/components/drinks/country-list"
import { TasteButton } from "@/components/drinks/taste-button"
import { Skeleton } from "@/components/ui/skeleton"
import { useError } from "@/hooks/use-error"
import { useQuery } from "@/hooks/use-query"
import { client } from "@/lib/api"
import { authClient } from "@/lib/auth-client"
import { drinkKeys } from "@/lib/drinks-cache"
import { flavourTone } from "@/lib/flavour-tone"

type DrinkDetailProps = {
  id: string
}

const IMAGE_SIZE = 384
const LOGO_SIZE = 32
const NOT_FOUND_STATUS = 404

const BackLink = () => {
  const t = useTranslations("drinkDetail")

  return (
    <Link
      href="/"
      className="flex h-9 w-fit items-center gap-1.5 rounded-full bg-card px-4 text-sm font-semibold text-muted-foreground ring-1 ring-border transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <ArrowLeft className="size-4" aria-hidden />
      {t("back")}
    </Link>
  )
}

const DrinkDetailSkeleton = () => (
  <div className="grid gap-10 md:grid-cols-2" aria-busy="true">
    <Skeleton className="aspect-square rounded-[2.5rem]" />
    <div className="flex flex-col justify-center gap-4">
      <Skeleton className="h-8 w-32 rounded-full" />
      <Skeleton className="h-16 w-3/4 rounded-2xl" />
      <Skeleton className="h-11 w-36 rounded-full" />
    </div>
  </div>
)

export const DrinkDetail = ({ id }: DrinkDetailProps) => {
  const t = useTranslations()
  const { onError } = useError("drink")
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const { data, isPending, isError, error } = useQuery(
    () => client.api.drinks[":id"].$get({ param: { id } }),
    {
      queryKey: drinkKeys.detail(id, session?.user.id),
      enabled: !isSessionPending,
    },
  )

  useEffect(() => {
    if (error && error.status !== NOT_FOUND_STATUS) {
      onError(error)
    }
  }, [error, onError])

  if (isPending) {
    return <DrinkDetailSkeleton />
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-muted-foreground">
          {t(
            error.status === NOT_FOUND_STATUS
              ? "drinkDetail.notFound"
              : "errors.default",
          )}
        </p>
        <BackLink />
      </div>
    )
  }

  const { flavour, imageUrl, brand, countries, tasted } = data.result

  return (
    <article className="flex flex-col gap-8">
      <title>{`${flavour} · Sipdex`}</title>
      <BackLink />
      <div className="grid items-center gap-10 md:grid-cols-2">
        <div
          className={cn(
            "relative flex aspect-square items-center justify-center overflow-hidden rounded-[2.5rem] p-10",
            flavourTone(id),
          )}
        >
          <span
            aria-hidden
            className="absolute -top-10 -right-10 size-48 rounded-full bg-white/25"
          />
          <span
            aria-hidden
            className="absolute bottom-8 left-8 text-4xl text-plum/30"
          >
            ✦
          </span>
          <Image
            src={imageUrl}
            alt={flavour}
            width={IMAGE_SIZE}
            height={IMAGE_SIZE}
            priority
            className="relative max-h-full w-auto -rotate-3 object-contain drop-shadow-[0_24px_30px_rgb(0_0_0/0.25)]"
          />
        </div>
        <div className="flex flex-col items-start gap-6">
          <div className="flex items-center gap-2 rounded-full bg-card py-1 pr-4 pl-1 ring-1 ring-border">
            <Image
              src={brand.logoUrl}
              alt=""
              width={LOGO_SIZE}
              height={LOGO_SIZE}
              className="size-8 rounded-full bg-white object-contain"
            />
            <span className="text-sm font-semibold tracking-wider uppercase">
              {brand.name}
            </span>
          </div>
          <h1 className="font-heading text-6xl leading-[0.95] font-semibold tracking-tight break-words sm:text-7xl">
            {flavour}
          </h1>
          <TasteButton id={id} tasted={tasted} withLabel />
          <CountryList countries={countries} />
        </div>
      </div>
    </article>
  )
}
