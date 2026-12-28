import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");

  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="text-3xl">{t("title")}</h1>
        <Link href="/" className="mt-6 inline-block text-primary underline-offset-4 hover:underline">
          {t("home")}
        </Link>
      </div>
    </main>
  );
}
