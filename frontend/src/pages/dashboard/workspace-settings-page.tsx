import { useState } from "react";
import { useParams } from "react-router-dom";
import { useWorkspace } from "@/hooks/use-workspaces";
import { useAuthStore } from "@/store/authStore";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {Loader2} from "lucide-react";
import WorkspaceSettingsGeneral from "@/components/workspace/workspace-settings-general.tsx";
import {
    DeleteWorkspaceDangerZone,
    LeaveWorkspaceDangerZone,
} from "@/components/workspace/workspace-danger-zone";
import WorkspaceSettingsMembers from "@/components/workspace/workspace-settings-members.tsx";
import {isValidUuid} from "@/lib/utils.ts";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";
import {PageHeader} from "@/components/layout/page-header.tsx";
import {getPageTitle} from "@/config/routes.ts";
import {useHorizontalSwipe} from "@/hooks/use-horizontal-swipe.ts";
import {useTranslation} from "react-i18next";

const WORKSPACE_SETTINGS_TABS = ["general", "members"] as const;
type WorkspaceSettingsTab = (typeof WORKSPACE_SETTINGS_TABS)[number];

function WorkspaceSettingsPage() {
    const { t } = useTranslation();
    const { workspaceId } = useParams<{ workspaceId: string }>();
    const safeWorkspaceId = workspaceId ?? "";
    const isValidId = isValidUuid(safeWorkspaceId);
    const currentUser = useAuthStore((state) => state.user);
    const [activeTab, setActiveTab] = useState<WorkspaceSettingsTab>("general");

    const { data: workspace, isLoading, isError } = useWorkspace(workspaceId);

    const swipeHandlers = useHorizontalSwipe({
        onSwipeLeft: () => {
            const idx = WORKSPACE_SETTINGS_TABS.indexOf(activeTab);
            if (idx < WORKSPACE_SETTINGS_TABS.length - 1) setActiveTab(WORKSPACE_SETTINGS_TABS[idx + 1]);
        },
        onSwipeRight: () => {
            const idx = WORKSPACE_SETTINGS_TABS.indexOf(activeTab);
            if (idx > 0) setActiveTab(WORKSPACE_SETTINGS_TABS[idx - 1]);
        },
    });

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!workspace || isError || !isValidId) {
        return <WorkspaceErrorState />;
    }

    const isOwner = workspace.ownerId === currentUser?.id;

    return (
        <div className="flex flex-1 flex-col max-w-3xl mx-auto space-y-4 w-full">
            <PageHeader
                title={getPageTitle()}
                description={t("workspace.settingsDesc")}
            />

            <div {...swipeHandlers} className="flex flex-1 flex-col w-full">
                <Tabs
                    value={activeTab}
                    onValueChange={(value) => setActiveTab(value as WorkspaceSettingsTab)}
                    className="flex flex-1 flex-col w-full"
                >
                    <TabsList variant='line' className="grid w-full grid-cols-2 lg:max-w-100">
                        <TabsTrigger value="general">{t("workspace.tabGeneral")}</TabsTrigger>
                        <TabsTrigger value="members">{t("workspace.tabMembers")}</TabsTrigger>
                    </TabsList>

                    <TabsContent value="general" className="space-y-4 mt-4">
                        <WorkspaceSettingsGeneral workspace={workspace} isOwner={isOwner} />
                        {isOwner ? (
                            <DeleteWorkspaceDangerZone workspace={workspace} />
                        ) : (
                            <LeaveWorkspaceDangerZone workspace={workspace} />
                        )}
                    </TabsContent>
                    
                    <TabsContent value="members" className="mt-4">
                        <WorkspaceSettingsMembers workspace={workspace} isOwner={isOwner} />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}

export default WorkspaceSettingsPage;