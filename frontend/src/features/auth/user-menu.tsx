"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/lib/api";

import { useUser } from "./use-user";

export function UserMenu() {
  const t = useTranslations("auth");
  const router = useRouter();
  const client = useQueryClient();
  const { data: user } = useUser();
  const logout = useMutation({
    mutationFn: () => api("/auth/logout", { method: "POST" }),
    onSettled: () => {
      client.clear();
      router.replace("/login");
    },
  });

  return (
    <div className="flex min-w-0 items-center gap-1">
      <span className="hidden truncate px-2 text-sm md:block md:flex-1">{user?.display_name}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("signOut")}
        title={t("signOut")}
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
      >
        <LogOut aria-hidden className="rtl:rotate-180" />
      </Button>
    </div>
  );
}
