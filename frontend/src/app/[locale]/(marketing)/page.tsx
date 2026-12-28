import { ArrowRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Brand } from "@/components/layout/brand";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { buttonVariants } from "@/components/ui/button";
import { AppPreview } from "@/features/landing/app-preview";
import { FeatureGrid } from "@/features/landing/feature-grid";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default async function LandingPage({ params }: PageProps<"/[locale]">) {
  setRequestLocale((await params).locale);
  const [t, nav] = await Promise.all([getTranslations("landing"), getTranslations("nav")]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-5">
      <header className="flex h-16 items-center justify-between">
        <Brand />
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
            {nav("openApp")}
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section className="pt-16 pb-14 text-center sm:pt-24">
          <p className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-muted-foreground">
            <span aria-hidden className="size-1.5 rounded-full bg-gold" />
            {t("badge")}
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl leading-tight font-semibold text-balance sm:text-6xl ltr:sm:leading-[1.08]">
            {t("title")}
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-balance text-muted-foreground">
            {t("intro")}
          </p>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ size: "lg" }), "mt-8 h-11 gap-2 px-6")}
          >
            {t("cta")}
            <ArrowRight aria-hidden className="rtl:rotate-180" />
          </Link>
        </section>

        <AppPreview />

        <section aria-labelledby="planned-title" className="py-24">
          <h2 id="planned-title" className="mb-8 text-center text-2xl font-semibold">
            {t("planned")}
          </h2>
          <FeatureGrid />
        </section>
      </main>

      <footer className="flex items-center justify-between border-t py-8 text-sm text-muted-foreground">
        <Brand />
        {t("footer")}
      </footer>
    </div>
  );
}
