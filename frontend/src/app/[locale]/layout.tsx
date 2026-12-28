import "@fontsource-variable/geist";
import "@fontsource-variable/vazirmatn";
import "../globals.css";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { QueryProvider } from "@/components/query-provider";
import { directionOf, routing } from "@/i18n/routing";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("title"), description: t("description") };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const direction = directionOf(locale);

  return (
    <html lang={locale} dir={direction} className="dark">
      <body className="min-h-dvh">
        <NextIntlClientProvider>
          <DirectionProvider direction={direction}>
            <QueryProvider>{children}</QueryProvider>
          </DirectionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
