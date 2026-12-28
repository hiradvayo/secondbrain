import { type ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

export function Panel({
  title,
  intro,
  danger,
  children,
}: {
  title: string;
  intro?: string;
  danger?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn("rounded-xl border bg-card p-5 text-sm", danger && "border-destructive/40")}
    >
      <h2 id={id} className="font-semibold">
        {title}
      </h2>
      {intro && <p className="mt-1 text-muted-foreground">{intro}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
