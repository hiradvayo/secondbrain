"use client";

import { useTranslations } from "next-intl";

import { ApiError } from "@/lib/api";

/** Turns a failed request into a sentence in the reader's language. */
export function useErrorMessage() {
  const t = useTranslations("errors");

  return (error: unknown) => {
    const code = error instanceof ApiError ? error.code : "unknown";
    return t.has(code) ? t(code) : t("unknown");
  };
}
