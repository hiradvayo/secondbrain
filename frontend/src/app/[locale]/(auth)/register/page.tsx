import { setRequestLocale } from "next-intl/server";

import { RegisterForm } from "@/features/auth/auth-forms";

export default async function Page({ params }: PageProps<"/[locale]/register">) {
  setRequestLocale((await params).locale);
  return <RegisterForm />;
}
