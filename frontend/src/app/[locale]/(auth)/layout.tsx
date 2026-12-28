import { setRequestLocale } from "next-intl/server";

import { Brand } from "@/components/layout/brand";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

export default async function AuthLayout({ children, params }: LayoutProps<"/[locale]">) {
  setRequestLocale((await params).locale);

  return (
    <div className="flex min-h-dvh flex-col px-5">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between">
        <Brand />
        <LanguageSwitcher />
      </header>
      <main className="mx-auto w-full max-w-sm flex-1 py-12 sm:py-20">{children}</main>
    </div>
  );
}
