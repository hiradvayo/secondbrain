import { setRequestLocale } from "next-intl/server";
import { Suspense } from "react";

import { LibraryView } from "@/features/items/library-view";

export default async function Page({ params }: PageProps<"/[locale]/library">) {
  setRequestLocale((await params).locale);
  return (
    <Suspense>
      <LibraryView />
    </Suspense>
  );
}
