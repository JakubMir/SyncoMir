import { useParams, Outlet } from "react-router-dom";
import { useWorkspace } from "@/hooks/use-workspaces";
import { isValidUuid } from "@/lib/utils";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state";
import { Loader2 } from "lucide-react";

function WorkspaceGuard() {
    const { workspaceId } = useParams<{ workspaceId: string }>();
    const safeWorkspaceId = workspaceId ?? "";
    const isValidId = isValidUuid(safeWorkspaceId);

    // Always call hook unconditionally before any early return (React Rules of Hooks)
    // Single auth request to backend for all sub-pages (disabled automatically when id is invalid)
    const { data: workspace, isLoading, isError } = useWorkspace(isValidId ? safeWorkspaceId : undefined);

    if (!isValidId) {
        return <WorkspaceErrorState />;
    }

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

    // Render sub-pages keyed by workspaceId so switching workspaces never retains stale draft/dialog state
    return <Outlet key={safeWorkspaceId} />;
}

export default WorkspaceGuard;