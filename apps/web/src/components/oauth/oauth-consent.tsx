"use client"

import { useQuery } from "@tanstack/react-query"
import { useTranslations } from "next-intl"
import { useSearchParams } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { oauthClient } from "@/lib/oauth-client"

const ADMIN_ROLE = "admin"

type Decision = "accept" | "deny"

// Consent page of the MCP OAuth flow (better-auth `mcp` plugin,
// `consentPage`): the signed-in user lets the client (Claude) act on Sipdex
// for them. better-auth then redirects back to the client.
export const OAuthConsent = () => {
  const t = useTranslations("oauth.consent")
  const tErrors = useTranslations("errors")
  const searchParams = useSearchParams()
  const clientId = searchParams.get("client_id") ?? ""
  const { data: session } = oauthClient.useSession()
  const [pending, setPending] = useState<Decision | null>(null)

  const { data: client } = useQuery({
    queryKey: ["oauth-client", clientId],
    queryFn: async () => {
      const { data } = await oauthClient.oauth2.publicClient({
        // eslint-disable-next-line camelcase -- OAuth parameter name
        query: { client_id: clientId },
      })

      return data
    },
    enabled: Boolean(clientId),
  })

  const decide = async (decision: Decision) => {
    setPending(decision)

    const { error } = await oauthClient.oauth2.consent({
      accept: decision === "accept",
    })

    if (error) {
      setPending(null)
      toast.error(error.message ?? tErrors("default"))
    }
  }

  const isAdmin = session?.user.role === ADMIN_ROLE

  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-xl">{t("title")}</CardTitle>
        <CardDescription>
          {t("description", { client: client?.client_name ?? clientId })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {session ? (
          <p>{t("signedInAs", { email: session.user.email })}</p>
        ) : null}
        {session && !isAdmin ? (
          <p role="alert" className="text-destructive">
            {t("notAdmin")}
          </p>
        ) : null}
      </CardContent>
      <CardFooter className="gap-2">
        <Button
          variant="outline"
          className="flex-1"
          disabled={pending !== null}
          onClick={() => void decide("deny")}
        >
          {pending === "deny" ? <Spinner /> : null}
          {t("deny")}
        </Button>
        <Button
          className="flex-1"
          disabled={pending !== null}
          onClick={() => void decide("accept")}
        >
          {pending === "accept" ? <Spinner /> : null}
          {t("accept")}
        </Button>
      </CardFooter>
    </Card>
  )
}
