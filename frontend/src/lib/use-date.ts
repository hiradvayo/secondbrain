"use client";

import { useLocale } from "next-intl";

/** A date in the reader's language and time zone. Persian gets the Persian calendar. */
export function useDate() {
  const locale = useLocale();
  const format = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  return (value: string) => format.format(new Date(value));
}
