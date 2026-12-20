import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button";
import { Loader2, Plus } from "lucide-react"
import { useCreateWorkspace, useWorkspaces } from "@/hooks/use-workspaces.ts";
import { Navigate, useNavigate } from "react-router-dom";
import { buildRoute } from "@/config/routes.ts";
import WorkspaceDialog from "@/components/workspace/workspace-dialog.tsx";
import type { WorkspaceValues } from "@/lib/validations/workspace-schema.ts";
import { toast } from "sonner";

function OverviewPage() {
    const navigate = useNavigate();
    const { data: workspaces = [], isLoading, isError, refetch } = useWorkspaces();
    const createMutation = useCreateWorkspace();
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

    const handleCreateWorkspace = async (values: WorkspaceValues) => {
        try {
            const created = await createMutation.mutateAsync(values);
            setIsCreateDialogOpen(false);
            navigate(buildRoute.workspaceOverview(created.id));
        } catch (error) {
            toast.error("Failed to create workspace");
            throw error;
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-full">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="flex flex-col items-center justify-center min-h-full space-y-4 text-center">
                <p className="text-sm text-destructive font-medium">Failed to load workspaces.</p>
                <Button variant="outline" onClick={() => void refetch()}>Try again</Button>
            </div>
        );
    }

    if (workspaces.length === 0) {
        return (<>
                <div
                    className="flex flex-col items-center justify-center min-h-full space-y-6 text-center">
                    <Card className="w-full max-w-md border-dashed border-2 shadow-none bg-transparent">
                        <CardHeader>
                            <CardTitle className="text-2xl font-bold tracking-tight">Welcome to SyncoMir!</CardTitle>
                            <CardDescription className="text-base">
                                You have no workspaces to show. Start by creating your first one.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button onClick={() => setIsCreateDialogOpen(true)} className="primary-btn-text gap-1.5 cursor-pointer">
                                <Plus className="w-4 h-4" aria-hidden="true" />
                                Create workspace
                            </Button>
                        </CardContent>
                    </Card>
                </div>
                <WorkspaceDialog
                    mode="create"
                    open={isCreateDialogOpen}
                    onOpenChange={setIsCreateDialogOpen}
                    onSubmit={handleCreateWorkspace}
                />
            </>
        )
    }

    return <Navigate to={buildRoute.workspaceOverview(workspaces[0].id)} replace />;
}

export default OverviewPage