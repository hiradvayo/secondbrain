import { setRequestLocale } from "next-intl/server";

import { PlannedPage } from "@/components/layout/planned-page";

export default async function Page({ params }: PageProps<"/[locale]/dashboard">) {
  setRequestLocale((await params).locale);
  return <PlannedPage section="dashboard" phase={4} />;
}
