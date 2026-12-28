import { setRequestLocale } from "next-intl/server";

import { LoginForm } from "@/features/auth/auth-forms";

export default async function Page({ params }: PageProps<"/[locale]/login">) {
  setRequestLocale((await params).locale);
  return <LoginForm />;
}
