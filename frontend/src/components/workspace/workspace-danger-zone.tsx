import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { useAuthStore } from "@/store/authStore";
import { useDeleteWorkspace, useRemoveMembers } from "@/hooks/use-workspaces";
import type { Workspace } from "@/types";

interface DangerZoneCardProps {
    actionTitle: string;
    actionDescription: string;
    children: ReactNode;
}

function DangerZoneCard({ actionTitle, actionDescription, children }: DangerZoneCardProps) {
    return (
        <Card className="border-destructive/50">
            <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>Irreversible and destructive actions.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-between sm:items-center flex-col sm:flex-row">
                <div>
                    <h4 className="font-medium text-sm">{actionTitle}</h4>
                    <p className="text-sm text-muted-foreground">{actionDescription}</p>
                </div>
                {children}
            </CardContent>
        </Card>
    );
}

/** Explicit Danger Zone variant for workspace owners (permanent deletion). */
export function DeleteWorkspaceDangerZone({ workspace }: { workspace: Workspace }) {
    const navigate = useNavigate();
    const deleteMutation = useDeleteWorkspace();

    const handleDelete = async () => {
        try {
            await deleteMutation.mutateAsync(workspace.id!);
            navigate(ROUTES.DASHBOARD, { replace: true });
        } catch {
            toast.error("Failed to delete workspace");
        }
    };

    return (
        <DangerZoneCard
            actionTitle="Delete Workspace"
            actionDescription="Permanently delete this workspace and all its data."
        >
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button
                        variant="destructive"
                        disabled={deleteMutation.isPending}
                        className="w-full sm:w-auto mt-4 sm:mt-0"
                    >
                        {deleteMutation.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />
                        ) : (
                            <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                        )}
                        Delete Workspace
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="truncate max-w-full">
                            Delete <strong>{workspace.name}</strong> ?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the workspace and remove all its data.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} variant="destructive">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </DangerZoneCard>
    );
}

/** Explicit Danger Zone variant for non-owner members (leaving workspace). */
export function LeaveWorkspaceDangerZone({ workspace }: { workspace: Workspace }) {
    const navigate = useNavigate();
    const currentUser = useAuthStore((state) => state.user);
    const removeMembersMutation = useRemoveMembers(workspace.id!);

    const handleLeaveWorkspace = async () => {
        if (!currentUser?.email) return;
        try {
            await removeMembersMutation.mutateAsync([currentUser.email]);
            navigate(ROUTES.DASHBOARD, { replace: true });
        } catch {
            toast.error("Failed to leave workspace");
        }
    };

    return (
        <DangerZoneCard
            actionTitle="Leave Workspace"
            actionDescription="Leave this workspace. You will lose access to all its data."
        >
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button
                        variant="destructive"
                        disabled={removeMembersMutation.isPending}
                        className="w-full sm:w-auto mt-4 sm:mt-0"
                    >
                        {removeMembersMutation.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />
                        ) : (
                            <LogOut className="w-4 h-4 mr-2" aria-hidden="true" />
                        )}
                        Leave Workspace
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Leave Workspace?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to leave <strong>{workspace.name}</strong>? You will lose access to all its data immediately.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleLeaveWorkspace} variant="destructive">
                            Leave
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </DangerZoneCard>
    );
}
