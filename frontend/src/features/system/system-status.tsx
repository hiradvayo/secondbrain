"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { fetchReadiness, type Readiness } from "./readiness";

const services = ["database", "queue", "ai"] as const;

type State = { kind: "checking" } | { kind: "failed" } | { kind: "done"; readiness: Readiness };

export function SystemStatus() {
  const t = useTranslations("settings");
  const [state, setState] = useState<State>({ kind: "checking" });

  const load = useCallback(
    () =>
      fetchReadiness().then(
        (readiness) => setState({ kind: "done", readiness }),
        () => setState({ kind: "failed" }),
      ),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const retry = () => {
    setState({ kind: "checking" });
    void load();
  };

  return (
    <section aria-labelledby="status-title" className="mt-6 rounded-xl border bg-card p-5 text-sm">
      <div className="flex items-center justify-between gap-4">
        <h2 id="status-title" className="font-semibold">
          {t("status")}
        </h2>
        <Button variant="outline" onClick={retry} disabled={state.kind === "checking"}>
          {t("retry")}
        </Button>
      </div>
      <div aria-live="polite">
        {state.kind === "failed" ? (
          <p className="mt-5 text-destructive">{t("failed")}</p>
        ) : (
          <dl className="mt-4 divide-y">
            {services.map((service) => {
              const status = state.kind === "done" ? state.readiness[service] : null;
              return (
                <div key={service} className="flex items-center justify-between py-3">
                  <dt>{t(service)}</dt>
                  <dd className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span
                      aria-hidden
                      className={cn(
                        "size-2 rounded-full",
                        status === "ok" && "bg-olive",
                        status === "unavailable" && "bg-destructive",
                        status === null && "bg-input",
                      )}
                    />
                    {t(status ?? "checking")}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
      </div>
    </section>
  );
}
