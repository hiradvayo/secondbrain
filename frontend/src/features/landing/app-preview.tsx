import { FileText, Lightbulb, Link2, Newspaper, Quote, StickyNote } from "lucide-react";
import { useTranslations } from "next-intl";

import { BrandMark } from "@/components/layout/brand";
import { sections } from "@/components/layout/sections";
import { cn } from "@/lib/utils";

const items = [
  { key: "memory", icon: StickyNote },
  { key: "article", icon: Newspaper },
  { key: "pdf", icon: FileText },
  { key: "idea", icon: Lightbulb },
  { key: "quote", icon: Quote },
] as const;

const menu = ["dashboard", "library", "collections", "search", "graph", "assistant"] as const;

/** A picture of the planned library screen. Sample content, deliberately not interactive. */
export function AppPreview() {
  const t = useTranslations("preview");
  const nav = useTranslations("nav");

  return (
    <figure>
      <div
        aria-hidden
        className="grid overflow-hidden rounded-xl border bg-surface text-start text-[13px] shadow-2xl shadow-black/60 select-none sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1.3fr)]"
      >
        <div className="hidden p-3 lg:block">
          <div className="flex items-center gap-2 px-2 font-semibold" dir="ltr">
            <BrandMark className="size-5" />
            SecondBrain
          </div>
          <ul className="mt-5 space-y-0.5">
            {menu.map((key) => {
              const Icon = sections[key].icon;
              return (
                <li
                  key={key}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground",
                    key === "library" && "bg-accent font-medium text-foreground",
                  )}
                >
                  <Icon className="size-3.5" strokeWidth={1.75} />
                  {nav(key)}
                </li>
              );
            })}
          </ul>
        </div>

        <ul className="border-b bg-background sm:border-e sm:border-b-0 lg:border-s">
          {items.map(({ key, icon: Icon }, index) => (
            <li
              key={key}
              className={cn("flex gap-3 border-b px-4 py-3 last:border-b-0", index === 0 && "bg-card")}
            >
              <Icon
                className={cn(
                  "mt-0.5 size-4 shrink-0 text-muted-foreground",
                  index === 0 && "text-gold",
                )}
                strokeWidth={1.75}
              />
              <div className="min-w-0">
                <p className="truncate font-medium">{t(`items.${key}.title`)}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{t(`items.${key}.kind`)}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="bg-background p-6 sm:p-8">
          <p className="text-xl font-semibold text-balance">{t("items.memory.title")}</p>
          <p className="mt-4 leading-relaxed text-muted-foreground">{t("body1")}</p>
          <p className="mt-3 leading-relaxed text-muted-foreground">{t("body2")}</p>
          <p className="mt-8 text-xs text-muted-foreground">{t("linked")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["article", "idea"] as const).map((key) => (
              <span key={key} className="flex items-center gap-1.5 rounded-md border px-2 py-1">
                <Link2 className="size-3 text-olive" />
                {t(`items.${key}.title`)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted-foreground">{t("label")}</figcaption>
    </figure>
  );
}
