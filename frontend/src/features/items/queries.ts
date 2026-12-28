"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api";
import type { ItemOut, ItemPage, ItemPatch, TagOut } from "@/lib/api-types";

export type Filters = { type: string; tag: string; favorite: boolean };

export function listPath({ type, tag, favorite }: Filters, cursor: string): string {
  const query = new URLSearchParams();
  if (type) query.set("type", type);
  if (tag) query.set("tag", tag);
  if (favorite) query.set("favorite", "true");
  if (cursor) query.set("cursor", cursor);
  return query.size ? `/items?${query}` : "/items";
}

export function useItems(filters: Filters) {
  return useInfiniteQuery({
    queryKey: ["items", filters],
    queryFn: ({ pageParam }) => api<ItemPage>(listPath(filters, pageParam)),
    initialPageParam: "",
    getNextPageParam: (page) => page.next_cursor,
  });
}

export function useItem(id: string) {
  return useQuery({ queryKey: ["item", id], queryFn: () => api<ItemOut>(`/items/${id}`) });
}

export function useTags() {
  return useQuery({ queryKey: ["tags"], queryFn: () => api<TagOut[]>("/tags") });
}

/** After any change, lists and tag counts are fetched again. */
export function useRefreshLibrary() {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: ["items"] });
    void client.invalidateQueries({ queryKey: ["tags"] });
  };
}

export function useUpdateItem(id: string) {
  const client = useQueryClient();
  const refresh = useRefreshLibrary();
  return useMutation({
    mutationFn: (changes: ItemPatch) =>
      api<ItemOut>(`/items/${id}`, { method: "PATCH", body: changes }),
    onSuccess: (item) => {
      client.setQueryData(["item", id], item);
      refresh();
    },
  });
}
