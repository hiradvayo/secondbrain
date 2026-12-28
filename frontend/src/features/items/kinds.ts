import { FileText, Lightbulb, Link2, Newspaper, Package, Quote, StickyNote } from "lucide-react";

import type { ItemIn, ItemSummary } from "@/lib/api-types";

export type Kind = ItemSummary["type"];

export const kindIcons = {
  note: StickyNote,
  link: Link2,
  article: Newspaper,
  file: FileText,
  idea: Lightbulb,
  quote: Quote,
  resource: Package,
} as const;

/** The kinds that can be written by hand. Files arrive with uploads, in phase 5. */
export const creatable: ItemIn["type"][] = ["note", "link", "article", "idea", "quote", "resource"];

export const hasSource = (kind: Kind) => ["link", "article", "resource", "quote"].includes(kind);
export const hasAuthor = (kind: Kind) => ["article", "quote", "resource"].includes(kind);
