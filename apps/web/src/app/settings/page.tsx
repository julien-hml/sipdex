import type { Metadata } from "next"
import { useTranslations } from "next-intl"
import { getTranslations } from "next-intl/server"
import { PageHeader } from "@/components/layout/page-header"
import { SettingsForm } from "@/components/settings/settings-form"

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getTranslations("settings")

  return { title: t("title") }
}

const SettingsPage = () => {
  const t = useTranslations("settings")

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <SettingsForm />
    </div>
  )
}

export default SettingsPage
