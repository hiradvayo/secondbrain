"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Notice } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useErrorMessage } from "@/features/auth/use-error-message";
import { api } from "@/lib/api";
import type { TagOut } from "@/lib/api-types";

import { useRefreshLibrary } from "./queries";

/** Rename or delete the tag that is currently filtering the list. */
export function TagActions({ tag, onDeleted }: { tag: TagOut; onDeleted: () => void }) {
  const t = useTranslations("items");
  const message = useErrorMessage();
  const refresh = useRefreshLibrary();
  const [mode, setMode] = useState<"idle" | "rename" | "delete">("idle");
  const [name, setName] = useState(tag.name);

  const rename = useMutation({
    mutationFn: () => api(`/tags/${tag.id}`, { method: "PATCH", body: { name } }),
    onSuccess: () => {
      setMode("idle");
      refresh();
    },
  });
  const remove = useMutation({
    mutationFn: () => api(`/tags/${tag.id}`, { method: "DELETE" }),
    onSuccess: () => {
      refresh();
      onDeleted();
    },
  });

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {mode === "idle" && (
        <>
          <Button variant="ghost" size="sm" onClick={() => { setName(tag.name); setMode("rename"); }}>
            {t("renameTag")}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setMode("delete")}>
            {t("deleteTag")}
          </Button>
        </>
      )}
      {mode === "rename" && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            rename.mutate();
          }}
        >
          <Input autoFocus dir="auto" aria-label={t("renameTag")} value={name} maxLength={40} required onChange={(event) => setName(event.target.value)} className="w-48" />
          <Button type="submit" size="sm">{t("save")}</Button>
        </form>
      )}
      {mode === "delete" && (
        <Button variant="destructive" size="sm" onClick={() => remove.mutate()}>
          {t("confirmDeleteTag")}
        </Button>
      )}
      {mode !== "idle" && (
        <Button variant="ghost" size="sm" onClick={() => setMode("idle")}>
          {t("cancel")}
        </Button>
      )}
      {(rename.error ?? remove.error) && <Notice error={message(rename.error ?? remove.error)} />}
    </div>
  );
}
