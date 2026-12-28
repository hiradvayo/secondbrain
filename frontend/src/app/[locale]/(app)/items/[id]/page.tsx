import { setRequestLocale } from "next-intl/server";

import { ItemDetail } from "@/features/items/item-pages";

export default async function Page({ params }: PageProps<"/[locale]/items/[id]">) {
  setRequestLocale((await params).locale);
  return <ItemDetail />;
}
