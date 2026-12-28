import { getFormatter, getTranslations } from "next-intl/server";

import { PageHeader } from "./page-header";
import { type Section, sections } from "./sections";

/** An honest empty state: says what is coming and when, with no pretend data or controls. */
export async function PlannedPage({
  section,
  phase,
}: {
  section: Exclude<Section, "settings" | "library">;
  phase: number;
}) {
  const [t, format] = await Promise.all([getTranslations("planned"), getFormatter()]);
  const Icon = sections[section].icon;

  return (
    <>
      <PageHeader section={section} />
      <div className="grid flex-1 place-items-center px-6 py-20 text-center">
        <div className="max-w-sm">
          <div className="mx-auto grid size-12 place-items-center rounded-xl border bg-card shadow-sm">
            <Icon aria-hidden className="size-5 text-gold" strokeWidth={1.75} />
          </div>
          <h2 className="mt-5 text-base font-semibold">{t("label")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(section)}</p>
          <p className="mt-5 inline-block rounded-full border px-3 py-1 text-xs text-muted-foreground">
            {t("phase", { phase: format.number(phase) })}
          </p>
        </div>
      </div>
    </>
  );
}
