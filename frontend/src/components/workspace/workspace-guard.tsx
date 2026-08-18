import { useParams, Outlet } from "react-router-dom";
import { useWorkspace } from "@/hooks/use-workspaces";
import { isValidUuid } from "@/lib/utils";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state";
import { Loader2 } from "lucide-react";

function WorkspaceGuard() {
    const { workspaceId } = useParams<{ workspaceId: string }>();
    const safeWorkspaceId = workspaceId ?? "";
    const isValidId = isValidUuid(safeWorkspaceId);

    if (!isValidId) {
        return <WorkspaceErrorState />;
    }

    // Single auth request to backend for all sub-pages
    const { data: workspace, isLoading, isError } = useWorkspace(safeWorkspaceId);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (isError || !workspace) {
        return <WorkspaceErrorState />;
    }

    // Render sub-pages (tasks, shop-items, meals) only when workspace exists and belongs to the user
    return <Outlet />;
}

export default WorkspaceGuard;