import type { ItemIn, ItemOut } from "@/lib/api-types";

export type Draft = Required<Omit<ItemIn, "is_favorite">>;

export const emptyDraft = (type: Draft["type"]): Draft => ({
  type,
  title: "",
  description: "",
  content: "",
  source_url: "",
  source_author: "",
  tags: [],
});

export const draftOf = (item: ItemOut): Draft => ({
  type: item.type as Draft["type"],
  title: item.title,
  description: item.description,
  content: item.content,
  source_url: item.source_url,
  source_author: item.source_author,
  tags: item.tags.map((tag) => tag.name),
});
