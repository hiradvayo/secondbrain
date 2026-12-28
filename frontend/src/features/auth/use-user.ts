"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";
import type { UserOut } from "@/lib/api-types";

export const userKey = ["me"] as const;

export function useUser() {
  return useQuery({ queryKey: userKey, queryFn: () => api<UserOut>("/auth/me") });
}
