import { setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/layout/page-header";
import {
  DeletePanel,
  DevicesPanel,
  PasswordPanel,
  ProfilePanel,
} from "@/features/account/account-panels";
import { InvitesPanel } from "@/features/account/invites-panel";
import { SystemStatus } from "@/features/system/system-status";

export default async function Page({ params }: PageProps<"/[locale]/settings">) {
  setRequestLocale((await params).locale);

  return (
    <>
      <PageHeader section="settings" />
      <div className="w-full max-w-2xl space-y-4 px-5 py-8 md:px-8">
        <ProfilePanel />
        <InvitesPanel />
        <PasswordPanel />
        <DevicesPanel />
        <SystemStatus />
        <DeletePanel />
      </div>
    </>
  );
}
