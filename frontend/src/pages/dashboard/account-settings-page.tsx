import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/page-header";
import { AccountProfileCard } from "@/components/account/account-profile-card";
import { AccountAppearanceCard } from "@/components/account/account-appearance-card";
import { AccountControlsCard } from "@/components/account/account-controls-card";
import { AccountPasswordCard } from "@/components/account/account-password-card";
import { AccountDangerZone } from "@/components/account/account-danger-zone";
import { ROUTES } from "@/config/routes";
import { useTranslation } from "react-i18next";

function AccountSettingsPage() {
    const { t } = useTranslation();
    const user = useAuthStore((state) => state.user);

    if (!user) return null;

    return (
        <div className="max-w-3xl mx-auto space-y-6 w-full">
            <div>
                <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="mb-3 gap-1.5 border-border/70 text-foreground"
                >
                    <Link to={ROUTES.DASHBOARD}>
                        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> {t("errors.backToDashboard")}
                    </Link>
                </Button>
                <PageHeader
                    title={t("account.title")}
                    description={t("account.description")}
                />
            </div>

            <AccountProfileCard user={user} />
            <AccountAppearanceCard />
            <AccountControlsCard />
            <AccountPasswordCard />
            <AccountDangerZone user={user} />
        </div>
    );
}

export default AccountSettingsPage;
