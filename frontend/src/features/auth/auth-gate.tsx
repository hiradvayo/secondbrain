"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect } from "react";

import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/lib/api";

import { useErrorMessage } from "./use-error-message";
import { useUser } from "./use-user";

/**
 * Sends signed-out visitors to the sign-in page. This is for convenience only:
 * the API checks the session on every request, whatever the browser shows.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const message = useErrorMessage();
  const router = useRouter();
  const { data, error, refetch } = useUser();
  const signedOut = error instanceof ApiError && error.status === 401;

  useEffect(() => {
    if (signedOut) router.replace("/login");
  }, [signedOut, router]);

  if (data && !signedOut) return children;

  return (
    <div className="grid min-h-dvh place-items-center text-sm text-muted-foreground">
      {error && !signedOut ? (
        <div className="space-y-4 text-center">
          <p>{message(error)}</p>
          <Button variant="outline" onClick={() => void refetch()}>
            {t("settings.retry")}
          </Button>
        </div>
      ) : (
        <p>{t("auth.loading")}</p>
      )}
    </div>
  );
}
