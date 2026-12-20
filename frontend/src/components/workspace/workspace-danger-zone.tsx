import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "../ui/alert-dialog";
import { Button } from "../ui/button";
import {Loader2, LogOut, Trash2} from "lucide-react";
import type {Workspace} from "@/types";
import {ROUTES} from "@/config/routes.ts";
import {useNavigate} from "react-router-dom";
import {useAuthStore} from "@/store/authStore.ts";
import {useDeleteWorkspace, useRemoveMembers} from "@/hooks/use-workspaces.ts";

function WorkspaceDangerZone({workspace, isOwner}: {workspace: Workspace, isOwner: boolean}){
    const navigate = useNavigate();
    const currentUser = useAuthStore((state) => state.user);

    const deleteMutation = useDeleteWorkspace();
    const removeMembersMutation = useRemoveMembers(workspace.id!);

    const handleDelete = async () => {
        await deleteMutation.mutateAsync(workspace.id!);
        navigate(ROUTES.DASHBOARD, { replace: true });

    };

    const handleLeaveWorkspace = async () => {
        if (currentUser?.email) {
            await removeMembersMutation.mutateAsync([currentUser.email]);
            navigate(ROUTES.DASHBOARD, { replace: true });
        }
    };

    return (
        <Card className="border-destructive/50">
            <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>Irreversible and destructive actions.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-between sm:items-center flex-col sm:flex-row">
                <div>
                    <h4 className="font-medium text-sm">
                        {isOwner ? "Delete Workspace" : "Leave Workspace"}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                        {isOwner
                            ? "Permanently delete this workspace and all its data."
                            : "Leave this workspace. You will lose access to all its data."}
                    </p>
                </div>

                {isOwner ? (
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" disabled={deleteMutation.isPending} className="w-full sm:w-auto mt-4 sm:mt-0">
                                {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                                Delete Workspace
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle className="truncate max-w-full">Delete <strong>{workspace.name}</strong> ?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete the workspace and remove all its data.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={handleDelete}
                                    variant='destructive'
                                >
                                    Delete
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                ) : (
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" disabled={removeMembersMutation.isPending}>
                                {removeMembersMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <LogOut className="w-4 h-4 mr-2" />}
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
                                <AlertDialogAction
                                    onClick={handleLeaveWorkspace}
                                    variant='destructive'
                                >
                                    Leave
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                )}
            </CardContent>
        </Card>
    )
}

export default WorkspaceDangerZone;