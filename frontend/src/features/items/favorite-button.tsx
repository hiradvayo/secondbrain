"use client";

import { Star } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useUpdateItem } from "./queries";

export function FavoriteButton({ id, favorite }: { id: string; favorite: boolean }) {
  const t = useTranslations("items");
  const update = useUpdateItem(id);
  const label = t(favorite ? "unfavorite" : "favorite");

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-pressed={favorite}
      title={label}
      disabled={update.isPending}
      onClick={() => update.mutate({ is_favorite: !favorite })}
    >
      <Star aria-hidden className={cn(favorite ? "fill-gold text-gold" : "text-muted-foreground")} />
    </Button>
  );
}
