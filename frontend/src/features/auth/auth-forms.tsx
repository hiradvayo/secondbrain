"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { type FormEvent, useSyncExternalStore } from "react";

import { Field, formValues, Notice } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import type { UserOut } from "@/lib/api-types";

import { useErrorMessage } from "./use-error-message";
import { userKey } from "./use-user";

/** Posts the form, remembers the signed-in user and opens the app. */
function useSignIn(path: "/auth/login" | "/auth/register", extra: object = {}) {
  const router = useRouter();
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (values: object) =>
      api<UserOut>(path, { method: "POST", body: { ...values, ...extra } }),
    onSuccess: (user) => {
      client.clear();
      client.setQueryData(userKey, user);
      router.replace("/dashboard");
    },
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mutation.mutate(formValues(event.currentTarget));
  };
  return { mutation, onSubmit };
}

function Title({ title, intro }: { title: string; intro: string }) {
  return (
    <div className="text-center">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{intro}</p>
    </div>
  );
}

export function LoginForm() {
  const t = useTranslations("auth");
  const message = useErrorMessage();
  const { mutation, onSubmit } = useSignIn("/auth/login");

  return (
    <>
      <Title title={t("signInTitle")} intro={t("signInIntro")} />
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <Field label={t("email")} name="email" type="email" autoComplete="email" dir="ltr" required />
        <Field
          label={t("password")}
          name="password"
          type="password"
          autoComplete="current-password"
          dir="ltr"
          maxLength={128}
          required
        />
        {mutation.error && <Notice error={message(mutation.error)} />}
        <Button type="submit" className="h-10 w-full" disabled={mutation.isPending}>
          {t("signIn")}
        </Button>
      </form>
      <p className="mt-6 text-center text-xs text-muted-foreground">{t("noAccount")}</p>
    </>
  );
}

const subscribeToHash = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};

export function RegisterForm() {
  const t = useTranslations("auth");
  const message = useErrorMessage();
  // The invitation is after "#", so it is never sent to a server as part of the address.
  const invite = useSyncExternalStore(
    subscribeToHash,
    () => new URLSearchParams(window.location.hash.slice(1)).get("invite") ?? "",
    () => null,
  );
  const { mutation, onSubmit } = useSignIn("/auth/register", { invite });

  if (invite === null) return null;
  if (!invite) return <Title title={t("needInvite")} intro={t("needInviteBody")} />;

  return (
    <>
      <Title title={t("registerTitle")} intro={t("registerIntro")} />
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <Field label={t("name")} name="display_name" autoComplete="name" maxLength={80} required />
        <Field label={t("email")} name="email" type="email" autoComplete="email" dir="ltr" required />
        <Field
          label={t("password")}
          hint={t("passwordHint")}
          name="password"
          type="password"
          autoComplete="new-password"
          dir="ltr"
          minLength={10}
          maxLength={128}
          required
        />
        {mutation.error && <Notice error={message(mutation.error)} />}
        <Button type="submit" className="h-10 w-full" disabled={mutation.isPending}>
          {t("register")}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t("haveAccount")}{" "}
        <Link href="/login" className="text-foreground underline-offset-4 hover:underline">
          {t("signIn")}
        </Link>
      </p>
    </>
  );
}
