"use client"

import { cn } from "cn"
import { Settings } from "lucide-react"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { buttonVariants } from "@/components/ui/button"

// Gear in the header, like the mobile home screen's settings button.
export const SettingsLink = () => {
  const t = useTranslations("nav")
  const active = usePathname() === "/settings"

  return (
    <Link
      href="/settings"
      aria-label={t("settings")}
      title={t("settings")}
      aria-current={active ? "page" : false}
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon-lg" }),
        "size-11 rounded-full bg-card text-muted-foreground ring-1 ring-border",
        active && "bg-primary text-primary-foreground hover:bg-primary/90",
      )}
    >
      <Settings className="size-4.5" />
    </Link>
  )
}
