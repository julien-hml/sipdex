"use client"

import { useTranslations } from "next-intl"
import { SignInForm } from "@/components/auth/sign-in-form"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

// Login page of the MCP OAuth flow (better-auth `mcp` plugin, `loginPage`).
// Signing in through the oauth client resumes the authorization: better-auth
// answers with a redirect to the consent page or back to Claude.
export const OAuthSignIn = () => {
  const t = useTranslations("oauth.signIn")

  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <SignInForm oauth />
      </CardContent>
    </Card>
  )
}
