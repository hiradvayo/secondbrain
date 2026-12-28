"use client";

import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

import { type Section, sections } from "./sections";

const groups: { label: "workspace" | "explore" | null; items: Section[] }[] = [
  { label: "workspace", items: ["dashboard", "library", "collections"] },
  { label: "explore", items: ["search", "graph", "assistant"] },
  { label: null, items: ["settings"] },
];

/** A grouped sidebar on wide screens. On small ones the links wrap, so none are hidden. */
export function AppNav() {
  const pathname = usePathname();
  const t = useTranslations("nav");

  return (
    <nav
      aria-label={t("main")}
      className="flex flex-wrap gap-0.5 md:flex-1 md:flex-col md:flex-nowrap md:gap-5"
    >
      {groups.map(({ label, items }) => (
        <div key={items[0]} className={cn("contents md:block", !label && "md:mt-auto")}>
          {label && (
            <p className="mb-1 hidden px-2.5 text-xs text-muted-foreground/70 md:block">
              {t(label)}
            </p>
          )}
          <ul className="contents md:block md:space-y-0.5">
            {items.map((key) => {
              const { href, icon: Icon } = sections[key];
              // Item pages belong to the library.
              const active =
                pathname === href ||
                pathname.startsWith(`${href}/`) ||
                (key === "library" && pathname.startsWith("/items/"));
              return (
                <li key={key}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors",
                      active
                        ? "bg-accent font-medium text-foreground"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                    )}
                  >
                    <Icon aria-hidden className="size-4" strokeWidth={1.75} />
                    {t(key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
