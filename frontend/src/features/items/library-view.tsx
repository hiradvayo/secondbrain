"use client";

import { Library, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { useErrorMessage } from "@/features/auth/use-error-message";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useDate } from "@/lib/use-date";
import { cn } from "@/lib/utils";

import { FavoriteButton } from "./favorite-button";
import { creatable, kindIcons } from "./kinds";
import { NewMenu } from "./new-menu";
import { type Filters, useItems, useTags } from "./queries";
import { TagActions } from "./tag-actions";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors",
        active ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function LibraryView() {
  const t = useTranslations();
  const message = useErrorMessage();
  const date = useDate();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  // Filters live in the address, so "back" returns to the same view.
  const filters: Filters = {
    type: params.get("type") ?? "",
    tag: params.get("tag") ?? "",
    favorite: params.get("favorite") === "true",
  };
  const show = (changes: Partial<Filters>) => {
    const next = { ...filters, ...changes };
    const query = new URLSearchParams();
    if (next.type) query.set("type", next.type);
    if (next.tag) query.set("tag", next.tag);
    if (next.favorite) query.set("favorite", "true");
    router.replace(query.size ? `${pathname}?${query}` : pathname);
  };

  const { data: tags = [] } = useTags();
  const list = useItems(filters);
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  const filtered = Boolean(filters.type || filters.tag || filters.favorite);
  const currentTag = tags.find((tag) => tag.id === filters.tag);

  return (
    <>
      <PageHeader section="library">
        <NewMenu />
      </PageHeader>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-6 md:px-8">
        <div className="flex flex-wrap gap-2">
          <Chip active={!filters.type && !filters.favorite} onClick={() => show({ type: "", favorite: false })}>
            {t("items.all")}
          </Chip>
          <Chip active={filters.favorite} onClick={() => show({ favorite: !filters.favorite })}>
            <Star aria-hidden className="size-3" />
            {t("items.favorites")}
          </Chip>
          {creatable.map((kind) => (
            <Chip key={kind} active={filters.type === kind} onClick={() => show({ type: filters.type === kind ? "" : kind })}>
              {t(`types.${kind}`)}
            </Chip>
          ))}
        </div>

        {tags.length > 0 && (
          <div role="group" aria-label={t("items.tags")} className="mt-3 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Chip key={tag.id} active={filters.tag === tag.id} onClick={() => show({ tag: filters.tag === tag.id ? "" : tag.id })}>
                <span dir="auto">#{tag.name}</span>
                <span className="opacity-60">{tag.count}</span>
              </Chip>
            ))}
          </div>
        )}
        {currentTag && (
          <div className="mt-2">
            <TagActions key={currentTag.id} tag={currentTag} onDeleted={() => show({ tag: "" })} />
          </div>
        )}

        {list.error && <p role="alert" className="mt-8 text-sm text-destructive">{message(list.error)}</p>}
        {list.isPending && <p className="mt-8 text-sm text-muted-foreground">{t("auth.loading")}</p>}

        {list.data && items.length === 0 && (
          <div className="grid flex-1 place-items-center py-16 text-center">
            <div className="max-w-xs">
              <div className="mx-auto grid size-12 place-items-center rounded-xl border bg-card">
                <Library aria-hidden className="size-5 text-gold" strokeWidth={1.75} />
              </div>
              <h2 className="mt-4 font-semibold">{t(filtered ? "items.nothingTitle" : "items.emptyTitle")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t(filtered ? "items.nothingBody" : "items.emptyBody")}</p>
              {!filtered && (
                <Link href="/items/new/note" className={cn(buttonVariants(), "mt-5")}>
                  {t("items.createNote")}
                </Link>
              )}
            </div>
          </div>
        )}

        <ul className="mt-5 divide-y">
          {items.map((item) => {
            const Icon = kindIcons[item.type];
            return (
              <li key={item.id} className="flex items-start gap-2">
                <Link href={`/items/${item.id}`} className="group flex min-w-0 flex-1 gap-3 py-4">
                  <Icon aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                  <div className="min-w-0">
                    <h2 dir="auto" className="truncate text-start font-medium group-hover:underline">{item.title}</h2>
                    {item.excerpt && (
                      <p dir="auto" className="mt-0.5 line-clamp-2 text-start text-sm text-muted-foreground">{item.excerpt}</p>
                    )}
                    <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground/80">
                      <span>{t(`types.${item.type}`)}</span>
                      <span>{date(item.updated_at)}</span>
                      {item.tags.map((tag) => (
                        <span key={tag.id} dir="auto">#{tag.name}</span>
                      ))}
                    </p>
                  </div>
                </Link>
                <div className="pt-3">
                  <FavoriteButton id={item.id} favorite={item.is_favorite} />
                </div>
              </li>
            );
          })}
        </ul>

        {list.hasNextPage && (
          <Button variant="outline" className="mx-auto mt-4" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
            {t("items.loadMore")}
          </Button>
        )}
      </div>
    </>
  );
}
