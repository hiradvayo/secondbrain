"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";

import { Field, Notice } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useErrorMessage } from "@/features/auth/use-error-message";
import { RichEditor } from "@/features/editor/rich-editor";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import type { ItemOut } from "@/lib/api-types";

import type { Draft } from "./draft";
import { creatable, hasAuthor, hasSource } from "./kinds";
import { useRefreshLibrary } from "./queries";
import { addTag, TagInput } from "./tag-input";

/** Creates an item, or edits one when `id` is given. */
export function ItemForm({ id, initial }: { id?: string; initial: Draft }) {
  const t = useTranslations();
  const message = useErrorMessage();
  const router = useRouter();
  const client = useQueryClient();
  const refresh = useRefreshLibrary();
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(initial);
  const [tagText, setTagText] = useState("");
  const [dirty, setDirty] = useState(false);
  const typeId = useId();
  const descriptionId = useId();

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };

  const save = useMutation({
    mutationFn: (body: Draft) =>
      api<ItemOut>(id ? `/items/${id}` : "/items", { method: id ? "PATCH" : "POST", body }),
    onSuccess: (item) => {
      setDirty(false);
      client.setQueryData(["item", item.id], item);
      refresh();
      router.replace(`/items/${item.id}`);
    },
  });

  // Warn before closing the tab with unsaved work, and save with Ctrl or Cmd + S.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty) event.preventDefault();
    };
    const keys = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        form.current?.requestSubmit();
      }
    };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("keydown", keys);
    };
  }, [dirty]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate({ ...draft, tags: addTag(draft.tags, tagText) });
  };

  return (
    <form ref={form} onSubmit={onSubmit} className="mx-auto w-full max-w-3xl space-y-5 px-5 py-6 md:px-8">
      <div className="space-y-1.5">
        <Label htmlFor={typeId}>{t("items.type")}</Label>
        <select
          id={typeId}
          value={draft.type}
          onChange={(event) => set("type", event.target.value as Draft["type"])}
          className="h-10 w-full rounded-lg border bg-card px-2.5 text-sm sm:w-48"
        >
          {creatable.map((kind) => (
            <option key={kind} value={kind}>
              {t(`types.${kind}`)}
            </option>
          ))}
        </select>
      </div>

      <Field label={t("items.title")} dir="auto" value={draft.title} onChange={(event) => set("title", event.target.value)} maxLength={300} required autoFocus={!id} />

      {hasSource(draft.type) && (
        <Field label={t("items.url")} type="url" dir="ltr" placeholder="https://" value={draft.source_url} onChange={(event) => set("source_url", event.target.value)} maxLength={2000} required={draft.type === "link"} />
      )}
      {hasAuthor(draft.type) && (
        <Field label={t("items.author")} dir="auto" value={draft.source_author} onChange={(event) => set("source_author", event.target.value)} maxLength={200} />
      )}

      <div className="space-y-1.5">
        <Label htmlFor={descriptionId}>{t("items.description")}</Label>
        <Textarea id={descriptionId} dir="auto" rows={2} maxLength={2000} value={draft.description} onChange={(event) => set("description", event.target.value)} />
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-medium">{t("items.content")}</p>
        <RichEditor value={initial.content} onChange={(markdown) => set("content", markdown)} />
      </div>

      <TagInput value={draft.tags} onChange={(tags) => set("tags", tags)} draft={tagText} onDraft={setTagText} />

      {save.error && <Notice error={message(save.error)} />}
      <div className="flex gap-2">
        <Button type="submit" className="h-10 px-5" disabled={save.isPending}>
          {t("items.save")}
        </Button>
        <Button type="button" variant="ghost" className="h-10" onClick={() => router.back()}>
          {t("items.cancel")}
        </Button>
      </div>
    </form>
  );
}
