import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/layout/page-header";
import { emptyDraft } from "@/features/items/draft";
import { ItemForm } from "@/features/items/item-form";
import { creatable } from "@/features/items/kinds";

export function generateStaticParams() {
  return creatable.map((type) => ({ type }));
}

export default async function Page({ params }: PageProps<"/[locale]/items/new/[type]">) {
  const { locale, type } = await params;
  setRequestLocale(locale);
  const kind = creatable.find((known) => known === type);
  if (!kind) notFound();

  return (
    <>
      <PageHeader section="library" />
      <ItemForm key={kind} initial={emptyDraft(kind)} />
    </>
  );
}
