import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { type Section, sections } from "./sections";

export function PageHeader({ section, children }: { section: Section; children?: ReactNode }) {
  const t = useTranslations("nav");
  const Icon = sections[section].icon;

  return (
    <header className="flex h-14 items-center gap-2.5 border-b px-5 md:px-8">
      <Icon aria-hidden className="size-4 text-muted-foreground" strokeWidth={1.75} />
      <h1 className="text-sm font-medium">{t(section)}</h1>
      <div className="ms-auto">{children}</div>
    </header>
  );
}
