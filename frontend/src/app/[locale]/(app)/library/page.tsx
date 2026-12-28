import { setRequestLocale } from "next-intl/server";

import { PlannedPage } from "@/components/layout/planned-page";

export default async function Page({ params }: PageProps<"/[locale]/library">) {
  setRequestLocale((await params).locale);
  return <PlannedPage section="library" phase={3} />;
}
