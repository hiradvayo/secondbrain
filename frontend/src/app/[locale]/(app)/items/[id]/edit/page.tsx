import { setRequestLocale } from "next-intl/server";

import { EditItem } from "@/features/items/item-pages";

export default async function Page({ params }: PageProps<"/[locale]/items/[id]/edit">) {
  setRequestLocale((await params).locale);
  return <EditItem />;
}
