import { setRequestLocale } from "next-intl/server";

import { PlannedPage } from "@/components/layout/planned-page";

export default async function Page({ params }: PageProps<"/[locale]/assistant">) {
  setRequestLocale((await params).locale);
  return <PlannedPage section="assistant" phase={8} />;
}
