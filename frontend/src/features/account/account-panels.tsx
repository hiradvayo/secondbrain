"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import type { FormEvent } from "react";

import { Field, formValues, Notice } from "@/components/form";
import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/features/auth/use-error-message";
import { userKey, useUser } from "@/features/auth/use-user";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";
import type { SessionOut, UserOut } from "@/lib/api-types";

import { describeDevice } from "./device";
import { Panel } from "./panel";

const submit =
  (run: (values: Record<string, string>, form: HTMLFormElement) => void) =>
  (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    run(formValues(event.currentTarget), event.currentTarget);
  };

export function ProfilePanel() {
  const t = useTranslations("settings");
  const message = useErrorMessage();
  const client = useQueryClient();
  const { data: user } = useUser();
  const save = useMutation({
    mutationFn: (body: object) => api<UserOut>("/auth/me", { method: "PATCH", body }),
    onSuccess: (updated) => client.setQueryData(userKey, updated),
  });
  const auth = useTranslations("auth");

  return (
    <Panel title={t("profile")} intro={user?.email}>
      <form onSubmit={submit((values) => save.mutate(values))} className="space-y-3">
        <Field
          label={auth("name")}
          name="display_name"
          defaultValue={user?.display_name}
          maxLength={80}
          required
        />
        <Button type="submit" disabled={save.isPending}>
          {t("save")}
        </Button>
        <Notice
          error={save.error && message(save.error)}
          success={save.isSuccess ? t("saved") : null}
        />
      </form>
    </Panel>
  );
}

export function PasswordPanel() {
  const t = useTranslations("settings");
  const auth = useTranslations("auth");
  const message = useErrorMessage();
  const client = useQueryClient();
  const change = useMutation({
    mutationFn: ({ values }: { values: object; form: HTMLFormElement }) =>
      api("/auth/password", { method: "POST", body: values }),
    onSuccess: (_, { form }) => {
      form.reset();
      void client.invalidateQueries({ queryKey: ["sessions"] });
    },
  });

  return (
    <Panel title={t("passwordTitle")}>
      <form
        onSubmit={submit((values, form) => change.mutate({ values, form }))}
        className="space-y-3"
      >
        <Field
          label={t("currentPassword")}
          name="current_password"
          type="password"
          autoComplete="current-password"
          dir="ltr"
          required
        />
        <Field
          label={t("newPassword")}
          hint={auth("passwordHint")}
          name="new_password"
          type="password"
          autoComplete="new-password"
          dir="ltr"
          minLength={10}
          maxLength={128}
          required
        />
        <Button type="submit" disabled={change.isPending}>
          {t("changePassword")}
        </Button>
        <Notice
          error={change.error && message(change.error)}
          success={change.isSuccess ? t("passwordChanged") : null}
        />
      </form>
    </Panel>
  );
}

export function DevicesPanel() {
  const t = useTranslations("settings");
  const format = useFormatter();
  const client = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["sessions"],
    queryFn: () => api<SessionOut[]>("/auth/sessions"),
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api(`/auth/sessions/${id}`, { method: "DELETE" }),
    onSettled: () => client.invalidateQueries({ queryKey: ["sessions"] }),
  });

  return (
    <Panel title={t("devices")}>
      <ul className="divide-y">
        {data.map((session) => (
          <li key={session.id} className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="truncate">{describeDevice(session.user_agent)}</p>
              <p className="text-xs text-muted-foreground">
                {session.current
                  ? t("thisDevice")
                  : t("lastActive", {
                      when: format.dateTime(new Date(session.last_seen_at), {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }),
                    })}
              </p>
            </div>
            {!session.current && (
              <Button variant="outline" onClick={() => revoke.mutate(session.id)}>
                {t("revoke")}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function DeletePanel() {
  const t = useTranslations("settings");
  const auth = useTranslations("auth");
  const message = useErrorMessage();
  const client = useQueryClient();
  const router = useRouter();
  const remove = useMutation({
    mutationFn: (body: object) => api("/auth/me", { method: "DELETE", body }),
    onSuccess: () => {
      client.clear();
      router.replace("/");
    },
  });

  return (
    <Panel title={t("danger")} intro={t("dangerIntro")} danger>
      <form onSubmit={submit((values) => remove.mutate(values))} className="space-y-3">
        <Field
          label={auth("password")}
          name="password"
          type="password"
          autoComplete="current-password"
          dir="ltr"
          required
        />
        <Button type="submit" variant="destructive" disabled={remove.isPending}>
          {t("deleteAccount")}
        </Button>
        {remove.error && <Notice error={message(remove.error)} />}
      </form>
    </Panel>
  );
}
