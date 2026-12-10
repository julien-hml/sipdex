import type { Metadata } from "next"
import { useTranslations } from "next-intl"
import { getTranslations } from "next-intl/server"
import { AdminPanel } from "@/components/admin/admin-panel"
import { PageHeader } from "@/components/layout/page-header"

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getTranslations("admin")

  return { title: t("title") }
}

const AdminPage = () => {
  const t = useTranslations("admin")

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <PageHeader title={t("title")} subtitle={t("subtitle")} />
      <AdminPanel />
    </div>
  )
}

export default AdminPage
