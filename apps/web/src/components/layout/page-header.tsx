import type { ReactNode } from "react"

type PageHeaderProps = {
  title: ReactNode
  subtitle?: ReactNode
}

export const PageHeader = ({ title, subtitle }: PageHeaderProps) => (
  <div className="flex flex-col gap-2">
    <h1 className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
      {title}
    </h1>
    {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
  </div>
)
