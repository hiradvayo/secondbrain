import { Search, Sparkles, StickyNote } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

function Card({
  title,
  body,
  className,
  children,
}: {
  title: string;
  body: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <li className={cn("flex flex-col overflow-hidden rounded-xl border bg-card", className)}>
      <div aria-hidden className="flex h-44 items-center justify-center p-6 text-[13px] select-none">
        {children}
      </div>
      <div className="p-6 pt-0">
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </li>
  );
}

export function FeatureGrid() {
  const t = useTranslations("landing.features");

  return (
    <ul className="grid gap-4 md:grid-cols-5">
      <Card title={t("find.title")} body={t("find.body")} className="md:col-span-3">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2.5 rounded-lg border bg-background px-3 py-2.5">
            <Search className="size-4 text-muted-foreground" />
            {t("find.query")}
          </div>
          <div className="mx-3 flex items-center gap-2.5 rounded-b-lg border border-t-0 bg-surface px-3 py-2.5 text-muted-foreground">
            <StickyNote className="size-4 text-gold" />
            {t("find.result")}
          </div>
        </div>
      </Card>

      <Card title={t("ask.title")} body={t("ask.body")} className="md:col-span-2">
        <div className="w-full max-w-xs space-y-3">
          <p className="ms-auto w-fit rounded-lg bg-accent px-3 py-2">{t("ask.question")}</p>
          <p className="flex gap-2 leading-relaxed text-muted-foreground">
            <Sparkles className="mt-1 size-4 shrink-0 text-gold" />
            <span>
              {t("ask.answer")}
              <span className="ms-1.5 rounded border px-1 text-[10px] text-foreground">1</span>
            </span>
          </p>
        </div>
      </Card>

      <Card title={t("organize.title")} body={t("organize.body")} className="md:col-span-2">
        <div className="flex max-w-60 flex-wrap justify-center gap-2">
          {(["a", "b", "c", "d"] as const).map((tag, index) => (
            <span key={tag} className="flex items-center gap-2 rounded-full border px-3 py-1.5">
              <span className={cn("size-1.5 rounded-full", index % 2 ? "bg-olive" : "bg-gold")} />
              {t(`organize.tags.${tag}`)}
            </span>
          ))}
        </div>
      </Card>

      <Card title={t("connect.title")} body={t("connect.body")} className="md:col-span-3">
        <svg viewBox="0 0 320 130" className="h-full w-full max-w-sm">
          <g className="stroke-input" strokeWidth="1">
            <path d="M160 65L70 30M160 65L60 100M160 65L250 25M160 65L265 95M250 25L265 95M70 30L60 100" />
          </g>
          <circle cx="160" cy="65" r="11" className="fill-gold" />
          <g className="fill-foreground">
            <circle cx="70" cy="30" r="6" />
            <circle cx="250" cy="25" r="7" />
          </g>
          <g className="fill-olive">
            <circle cx="60" cy="100" r="7" />
            <circle cx="265" cy="95" r="6" />
          </g>
        </svg>
      </Card>
    </ul>
  );
}
