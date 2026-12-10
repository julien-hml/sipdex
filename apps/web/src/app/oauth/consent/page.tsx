import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import { OAuthConsent } from "@/components/oauth/oauth-consent"

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getTranslations("oauth.consent")

  return { title: t("title") }
}

const OAuthConsentPage = () => (
  <div className="py-6">
    <OAuthConsent />
  </div>
)

export default OAuthConsentPage
