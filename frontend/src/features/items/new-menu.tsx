"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "@/i18n/navigation";

import { creatable, kindIcons } from "./kinds";

export function NewMenu() {
  const t = useTranslations();
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={buttonVariants({ size: "sm" })}>
        <Plus aria-hidden />
        {t("items.new")}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        {creatable.map((kind) => {
          const Icon = kindIcons[kind];
          return (
            <DropdownMenuItem key={kind} onClick={() => router.push(`/items/new/${kind}`)}>
              <Icon aria-hidden />
              {t(`types.${kind}`)}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
