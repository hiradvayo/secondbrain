import { setRequestLocale } from "next-intl/server";

import { PlannedPage } from "@/components/layout/planned-page";

export default async function Page({ params }: PageProps<"/[locale]/collections">) {
  setRequestLocale((await params).locale);
  return <PlannedPage section="collections" phase={4} />;
}
