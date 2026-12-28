"use client";

import { useLocale, useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("language");
  const other = locale === "fa" ? "en" : "fa";

  return (
    <Link
      href={pathname}
      locale={other}
      lang={other}
      title={t("label")}
      className="rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      {t("switchTo")}
    </Link>
  );
}
