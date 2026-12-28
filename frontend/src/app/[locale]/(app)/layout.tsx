import { setRequestLocale } from "next-intl/server";

import { AppNav } from "@/components/layout/app-nav";
import { Brand } from "@/components/layout/brand";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { AuthGate } from "@/features/auth/auth-gate";
import { UserMenu } from "@/features/auth/user-menu";

export default async function AppLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AuthGate>
      <div className="bg-surface md:grid md:min-h-dvh md:grid-cols-[14rem_1fr]">
      <aside className="flex min-w-0 flex-col gap-3 p-3 md:sticky md:top-0 md:h-dvh md:gap-6">
        <div className="flex items-center justify-between px-2.5 pt-1">
          <Brand />
          <div className="flex items-center gap-1 md:hidden">
            <LanguageSwitcher />
            <UserMenu />
          </div>
        </div>
        <AppNav />
        <div className="hidden space-y-1 border-t px-0.5 pt-2 md:block">
          <LanguageSwitcher />
          <UserMenu />
        </div>
      </aside>
      {/* The content sits on its own panel, one step darker than the sidebar. */}
      <div className="flex min-w-0 flex-col md:py-2 md:pe-2">
        <main className="flex min-h-[70dvh] flex-1 flex-col border-t bg-background md:rounded-xl md:border">
          {children}
        </main>
      </div>
    </div>
    </AuthGate>
  );
}
