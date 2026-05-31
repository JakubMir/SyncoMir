import { useAuthStore } from "@/store/authStore"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {Loader2, PlusCircle} from "lucide-react"
import {useState} from "react";
import type {WorkspaceValues} from "@/lib/validations/workspace-schema.ts";
import {workspaceService} from "@/services/workspaceService.ts";
import WorkspaceDialog from "@/components/workspace/workspace-dialog.tsx";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import {useWorkspaces, WORKSPACES_QUERY_KEY} from "@/hooks/use-workspaces.ts";

function OverviewPage() {
    const { user } = useAuthStore()

    const [workspaceDialogOpen, setWorkspaceDialogOpen] = useState(false);

    const queryClient = useQueryClient();

    const { data: workspaces = [], isLoading } = useWorkspaces();

    const createWorkspaceMutation = useMutation({
        mutationFn: (values: WorkspaceValues) => workspaceService.createWorkspace(values),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
            setWorkspaceDialogOpen(false);
        },
    });

    if (isLoading) {
        return (
            <div className="flex justify-center items-center min-h-full">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
            </div>
        );
    }

    const hasWorkspaces = workspaces.length > 0;

    async function handleCreateWorkspace(values: WorkspaceValues) {
        await createWorkspaceMutation.mutateAsync(values)
    }

    if (!hasWorkspaces) {
        return (<>
                <div
                    className="flex flex-col items-center justify-center min-h-full space-y-6 text-center">
                    <Card className="w-full max-w-md border-dashed border-2 shadow-none bg-transparent">
                        <CardHeader>
                            <CardTitle className="text-2xl font-bold tracking-tight">Welcome to SyncoMir!</CardTitle>
                            <CardDescription className="text-base">
                                You have no workspaces to show. Start with creating one.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex justify-center pb-0">
                            <Button size="lg" className="gap-2 primary-btn-text cursor-pointer" onClick={() => setWorkspaceDialogOpen(true)}>
                                <PlusCircle className="w-5 h-5"/>
                                Create new workspace
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                <WorkspaceDialog
                    mode="create"
                    open={workspaceDialogOpen}
                    onOpenChange={setWorkspaceDialogOpen}
                    onSubmit={handleCreateWorkspace}
                />
            </>
        )
    }

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight">Welcome back, {user?.name}</h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {workspaces.map(ws => (
                    <Card key={ws.id}>
                        <CardHeader>
                            <CardTitle>{ws.name}</CardTitle>
                        </CardHeader>
                    </Card>
                ))}
            </div>

            <p className="text-muted-foreground">You will see your overview here soon.</p>
            {/* TODO show data from workspace like shopping, meals etc */}

            <Button onClick={() => setWorkspaceDialogOpen(true)} className="mt-4 primary-btn-text cursor-pointer">
                Create another workspace
            </Button>

            <WorkspaceDialog
                mode="create"
                open={workspaceDialogOpen}
                onOpenChange={setWorkspaceDialogOpen}
                onSubmit={handleCreateWorkspace}
            />
        </div>
    );
}

export default OverviewPage