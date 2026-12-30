import { useEffect, useRef } from "react";
import { Outlet, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { groupKeys, useWorkspaceGroup } from "@/hooks/use-groups.ts";
import { isValidUuid } from "@/lib/utils.ts";
import { ROUTES } from "@/config/routes.ts";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";

export default function GroupGuard() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { groupId } = useParams<{ groupId: string }>();
    const safeGroupId = groupId ?? "";
    const isValidId = isValidUuid(safeGroupId);

    const { data: group, isLoading, isError } = useWorkspaceGroup(
        isValidId ? safeGroupId : undefined
    );

    // Track in an effect whether this group was previously loaded so live revocation redirects cleanly
    const hadLoadedRef = useRef(false);
    useEffect(() => {
        hadLoadedRef.current = false;
    }, [safeGroupId]);

    useEffect(() => {
        // Check error BEFORE `group` because TanStack Query v5 retains stale `data` on a failed 403 refetch
        if (!isLoading && isError && hadLoadedRef.current) {
            queryClient.removeQueries({ queryKey: groupKeys.detail(safeGroupId) });
            navigate(ROUTES.DASHBOARD, { replace: true });
            return;
        }
        if (group && !isError) {
            hadLoadedRef.current = true;
        }
    }, [group, isLoading, isError, safeGroupId, queryClient, navigate]);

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

    if (isError || !group) {
        return <WorkspaceErrorState />;
    }

    return <Outlet key={safeGroupId} />;
}
