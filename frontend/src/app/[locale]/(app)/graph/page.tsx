import { setRequestLocale } from "next-intl/server";

import { PlannedPage } from "@/components/layout/planned-page";

export default async function Page({ params }: PageProps<"/[locale]/graph">) {
  setRequestLocale((await params).locale);
  return <PlannedPage section="graph" phase={9} />;
}
