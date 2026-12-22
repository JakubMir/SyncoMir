import { useAuthStore } from "@/store/authStore";
import { PageHeader } from "@/components/layout/page-header";
import { AccountProfileCard } from "@/components/account/account-profile-card";
import { AccountPasswordCard } from "@/components/account/account-password-card";
import { AccountDangerZone } from "@/components/account/account-danger-zone";

function AccountSettingsPage() {
    const user = useAuthStore((state) => state.user);

    if (!user) return null;

    return (
        <div className="max-w-3xl mx-auto space-y-6 w-full">
            <PageHeader
                title="Account Settings"
                description="Manage your profile details, password, and account security."
            />

            <AccountProfileCard user={user} />
            <AccountPasswordCard />
            <AccountDangerZone user={user} />
        </div>
    );
}

export default AccountSettingsPage;
