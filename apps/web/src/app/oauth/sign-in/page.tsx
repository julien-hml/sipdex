import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { OAuthSignIn } from "@/components/oauth/oauth-sign-in"

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getTranslations("oauth.signIn")

  return { title: t("title") }
}

const OAuthSignInPage = () => (
  <div className="py-6">
    <OAuthSignIn />
  </div>
)

export default OAuthSignInPage
