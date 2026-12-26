import { useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useWorkspaceGroup } from "@/hooks/use-groups.ts";
import { useWorkspaces } from "@/hooks/use-workspaces.ts";
import { useAuthStore } from "@/store/authStore.ts";
import { PageHeader } from "@/components/layout/page-header.tsx";
import { GroupSettingsGeneral } from "@/components/group/group-settings-general.tsx";
import { DeleteGroupDangerZone } from "@/components/group/group-danger-zone.tsx";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";
import { getPageTitle } from "@/config/routes.ts";
import { isValidUuid } from "@/lib/utils.ts";

export default function GroupSettingsPage() {
    const { t } = useTranslation();
    const { groupId } = useParams<{ groupId: string }>();
    const safeGroupId = groupId ?? "";
    const isValidId = isValidUuid(safeGroupId);
    const currentUser = useAuthStore((state) => state.user);

    const { data: group, isLoading, isError } = useWorkspaceGroup(
        isValidId ? safeGroupId : undefined
    );
    const { data: allWorkspaces = [] } = useWorkspaces();

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!group || isError || !isValidId) {
        return <WorkspaceErrorState />;
    }

    const isOwner = group.ownerId === currentUser?.id;

    return (
        <div className="max-w-3xl mx-auto space-y-4 w-full pb-10">
            <PageHeader title={getPageTitle()} description={t("groups.settingsDesc")} />

            <GroupSettingsGeneral
                group={group}
                workspaces={allWorkspaces}
                isOwner={isOwner}
            />

            {isOwner && <DeleteGroupDangerZone group={group} />}
        </div>
    );
}
