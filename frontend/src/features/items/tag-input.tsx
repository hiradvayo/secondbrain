"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useTags } from "./queries";

/** Adds a tag, ignoring blanks and repeats that differ only in case. */
export function addTag(tags: string[], name: string): string[] {
  const clean = name.trim().slice(0, 40);
  const known = tags.some((tag) => tag.toLowerCase() === clean.toLowerCase());
  return clean && !known && tags.length < 20 ? [...tags, clean] : tags;
}

export function TagInput({
  value,
  onChange,
  draft,
  onDraft,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  draft: string;
  onDraft: (text: string) => void;
}) {
  const t = useTranslations("items");
  const id = useId();
  const { data: existing = [] } = useTags();
  const [composing, setComposing] = useState(false);

  const commit = () => {
    onChange(addTag(value, draft));
    onDraft("");
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{t("tags")}</Label>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((tag) => (
            <li key={tag} className="flex items-center gap-1 rounded-full border py-1 ps-3 pe-1.5 text-xs">
              <span dir="auto">{tag}</span>
              <button type="button" aria-label={t("removeTag", { name: tag })} onClick={() => onChange(value.filter((other) => other !== tag))}>
                <X aria-hidden className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        dir="auto"
        list={`${id}-known`}
        placeholder={t("addTag")}
        value={draft}
        maxLength={40}
        className="h-10"
        onChange={(event) => onDraft(event.target.value)}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={() => setComposing(false)}
        onKeyDown={(event) => {
          // A comma (either alphabet) or Enter finishes a tag instead of sending the form.
          if (!composing && (event.key === "Enter" || event.key === "," || event.key === "،")) {
            event.preventDefault();
            commit();
          }
        }}
        onBlur={commit}
      />
      <datalist id={`${id}-known`}>
        {existing.map((tag) => (
          <option key={tag.id} value={tag.name} />
        ))}
      </datalist>
    </div>
  );
}
