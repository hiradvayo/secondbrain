import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "fa"],
  defaultLocale: "en",
});

export type Locale = (typeof routing.locales)[number];

export function directionOf(locale: string): "ltr" | "rtl" {
  return locale === "fa" ? "rtl" : "ltr";
}
