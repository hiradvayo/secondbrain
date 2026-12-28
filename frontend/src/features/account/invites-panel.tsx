"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";

import { Field, formValues, Notice } from "@/components/form";
import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/features/auth/use-error-message";
import { useUser } from "@/features/auth/use-user";
import { api } from "@/lib/api";
import type { InviteOut, NewInviteOut } from "@/lib/api-types";

import { Panel } from "./panel";

const key = ["invites"];

function status(invite: InviteOut): "used" | "expired" | "open" {
  if (invite.used_at) return "used";
  return new Date(invite.expires_at) < new Date() ? "expired" : "open";
}

/** Only administrators see this; the API enforces that too. */
export function InvitesPanel() {
  const { data: user } = useUser();
  return user?.is_admin ? <Invites /> : null;
}

function Invites() {
  const t = useTranslations("settings");
  const locale = useLocale();
  const message = useErrorMessage();
  const client = useQueryClient();
  const [copied, setCopied] = useState(false);
  const { data = [] } = useQuery({ queryKey: key, queryFn: () => api<InviteOut[]>("/invites") });
  const refresh = () => client.invalidateQueries({ queryKey: key });

  const create = useMutation({
    mutationFn: (email: string) =>
      api<NewInviteOut>("/invites", { method: "POST", body: { email: email || null } }),
    onSuccess: () => {
      setCopied(false);
      void refresh();
    },
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api(`/invites/${id}`, { method: "DELETE" }),
    onSettled: refresh,
  });

  const link = create.data && `${window.location.origin}/${locale}/register#invite=${create.data.token}`;

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    create.mutate(formValues(event.currentTarget).email);
  };

  return (
    <Panel title={t("invites")} intro={t("invitesIntro")}>
      <form onSubmit={onSubmit} className="space-y-3">
        <Field label={t("inviteEmail")} name="email" type="email" dir="ltr" />
        <Button type="submit" disabled={create.isPending}>
          {t("createInvite")}
        </Button>
        {create.error && <Notice error={message(create.error)} />}
      </form>

      {link && (
        <div className="mt-4 rounded-lg border bg-background p-3">
          <p>{t("inviteReady")}</p>
          <p dir="ltr" className="mt-2 text-xs break-all text-muted-foreground select-all">
            {link}
          </p>
          <Button
            variant="outline"
            className="mt-3"
            // Without HTTPS the browser offers no clipboard; the link can still be selected.
            onClick={() => void navigator.clipboard?.writeText(link).then(() => setCopied(true))}
          >
            {t(copied ? "copied" : "copy")}
          </Button>
        </div>
      )}

      <ul className="mt-4 divide-y">
        {data.map((invite) => (
          <li key={invite.id} className="flex items-center justify-between gap-4 py-3">
            <span className="min-w-0 truncate">{invite.email ?? t("anyone")}</span>
            <span className="flex items-center gap-3 text-muted-foreground">
              {t(status(invite))}
              {!invite.used_at && (
                <Button variant="ghost" onClick={() => revoke.mutate(invite.id)}>
                  {t("cancel")}
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
