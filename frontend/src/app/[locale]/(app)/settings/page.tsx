import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/layout/page-header";
import { SystemStatus } from "@/features/system/system-status";

export default async function Page({ params }: PageProps<"/[locale]/settings">) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("settings");

  return (
    <>
      <PageHeader section="settings" />
      <div className="w-full max-w-2xl px-5 py-8 md:px-8">
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
        <SystemStatus />
      </div>
    </>
  );
}
