"use client"

import { LogOut } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { authClient } from "@/lib/auth-client"

type ProfileViewProps = {
  email: string
}

export const ProfileView = ({ email }: ProfileViewProps) => {
  const t = useTranslations("profile")
  const [isLoading, setIsLoading] = useState(false)

  const onLogout = async () => {
    setIsLoading(true)
    await authClient.signOut()
  }

  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardHeader className="items-center text-center">
        <div
          aria-hidden
          className="mx-auto mb-3 flex size-20 -rotate-6 items-center justify-center rounded-[1.75rem] bg-lime font-heading text-4xl font-semibold text-plum uppercase"
        >
          {email.charAt(0)}
        </div>
        <CardTitle className="text-3xl">{t("title")}</CardTitle>
        <CardDescription>{t("signedInAs", { email })}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          disabled={isLoading}
          onClick={() => void onLogout()}
        >
          {isLoading ? <Spinner /> : <LogOut />}
          {t("logout")}
        </Button>
      </CardContent>
    </Card>
  )
}
