"use client";

import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { useErrorMessage } from "@/features/auth/use-error-message";
import { RichText } from "@/features/editor/rich-text";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import type { ItemOut } from "@/lib/api-types";
import { useDate } from "@/lib/use-date";

import { FavoriteButton } from "./favorite-button";
import { ItemForm } from "./item-form";
import { draftOf } from "./draft";
import { kindIcons } from "./kinds";
import { useItem, useRefreshLibrary } from "./queries";

function Status({ error }: { error: unknown }) {
  const t = useTranslations();
  const message = useErrorMessage();
  return (
    <div className="px-5 py-10 text-center text-sm text-muted-foreground">
      <p>{error ? message(error) : t("auth.loading")}</p>
      {Boolean(error) && (
        <Link href="/library" className="mt-3 inline-block text-foreground underline underline-offset-4">
          {t("items.back")}
        </Link>
      )}
    </div>
  );
}

function BackLink() {
  const t = useTranslations("items");
  return (
    <Link href="/library" className={buttonVariants({ variant: "ghost", size: "sm" })}>
      <ArrowLeft aria-hidden className="rtl:rotate-180" />
      {t("back")}
    </Link>
  );
}

export function ItemDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: item, error } = useItem(id);

  useEffect(() => {
    // Feeds "recently viewed" on the dashboard. Failure does not matter here.
    api(`/items/${id}/view`, { method: "POST" }).catch(() => {});
  }, [id]);

  return (
    <>
      <PageHeader section="library">
        <BackLink />
      </PageHeader>
      {item ? <Detail item={item} /> : <Status error={error} />}
    </>
  );
}

function Detail({ item }: { item: ItemOut }) {
  const t = useTranslations();
  const date = useDate();
  const router = useRouter();
  const message = useErrorMessage();
  const refresh = useRefreshLibrary();
  const [confirming, setConfirming] = useState(false);
  const Icon = kindIcons[item.type];
  const remove = useMutation({
    mutationFn: () => api(`/items/${item.id}`, { method: "DELETE" }),
    onSuccess: () => {
      refresh();
      router.replace("/library");
    },
  });

  return (
    <article className="mx-auto w-full max-w-3xl px-5 py-6 md:px-8">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Icon aria-hidden className="size-4" strokeWidth={1.75} />
          {t(`types.${item.type}`)}
        </p>
        <div className="flex items-center gap-1">
          <FavoriteButton id={item.id} favorite={item.is_favorite} />
          <Link href={`/items/${item.id}/edit`} className={buttonVariants({ variant: "outline" })}>
            <Pencil aria-hidden />
            {t("items.edit")}
          </Link>
          {confirming ? (
            <>
              <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate()}>
                {t("items.confirmDelete")}
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                {t("items.cancel")}
              </Button>
            </>
          ) : (
            <Button variant="ghost" size="icon" aria-label={t("items.delete")} title={t("items.delete")} onClick={() => setConfirming(true)}>
              <Trash2 aria-hidden />
            </Button>
          )}
        </div>
      </div>

      {remove.error && <p role="alert" className="mt-3 text-sm text-destructive">{message(remove.error)}</p>}

      <h2 dir="auto" className="mt-4 text-start text-3xl font-semibold text-balance">{item.title}</h2>
      {item.source_author && <p dir="auto" className="mt-2 text-start text-muted-foreground">{item.source_author}</p>}
      {item.source_url && (
        <a href={item.source_url} target="_blank" rel="noopener noreferrer nofollow" dir="ltr" className="mt-3 inline-flex max-w-full items-center gap-1.5 text-sm text-gold underline-offset-4 hover:underline">
          <span className="truncate">{item.source_url}</span>
          <ExternalLink aria-hidden className="size-3.5 shrink-0" />
        </a>
      )}
      {item.description && <p dir="auto" className="mt-4 text-start text-lg leading-relaxed text-muted-foreground">{item.description}</p>}
      {item.content && (
        <div className="mt-6">
          <RichText markdown={item.content} />
        </div>
      )}

      <footer className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
        {item.tags.map((tag) => (
          <Link key={tag.id} href={`/library?tag=${tag.id}`} dir="auto" className="rounded-full border px-2.5 py-1 hover:text-foreground">
            #{tag.name}
          </Link>
        ))}
        <span>{t("items.created", { date: date(item.created_at) })}</span>
        <span>{t("items.updated", { date: date(item.updated_at) })}</span>
      </footer>
    </article>
  );
}

export function EditItem() {
  const { id } = useParams<{ id: string }>();
  const { data: item, error } = useItem(id);

  return (
    <>
      <PageHeader section="library">
        <BackLink />
      </PageHeader>
      {item ? <ItemForm key={item.id} id={item.id} initial={draftOf(item)} /> : <Status error={error} />}
    </>
  );
}
