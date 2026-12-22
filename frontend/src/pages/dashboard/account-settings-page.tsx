import { useAuthStore } from "@/store/authStore";
import { PageHeader } from "@/components/layout/page-header";
import { AccountProfileCard } from "@/components/account/account-profile-card";
import { AccountPasswordCard } from "@/components/account/account-password-card";
import { AccountDangerZone } from "@/components/account/account-danger-zone";
import { useTranslation } from "react-i18next";

function AccountSettingsPage() {
    const { t } = useTranslation();
    const user = useAuthStore((state) => state.user);

    if (!user) return null;

    return (
        <div className="max-w-3xl mx-auto space-y-6 w-full">
            <PageHeader
                title={t("account.title")}
                description={t("account.description")}
            />

            <AccountProfileCard user={user} />
            <AccountPasswordCard />
            <AccountDangerZone user={user} />
        </div>
    );
}

export default AccountSettingsPage;
