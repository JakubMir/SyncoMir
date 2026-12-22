import { useNavigate } from "react-router-dom";
import { Loader2, Trash2 } from "lucide-react";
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
import { useDeleteAccount } from "@/hooks/use-user";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { ROUTES } from "@/config/routes";
import type { User } from "@/types";

export function AccountDangerZone({ user }: { user: User }) {
    const navigate = useNavigate();
    const { data: workspaces = [] } = useWorkspaces();
    const deleteAccountMutation = useDeleteAccount();

    const ownedCount = workspaces.filter((ws) => ws.ownerId === user.id).length;
    const isBlockedByOwnership = ownedCount > 0;

    const handleDeleteAccount = async () => {
        try {
            await deleteAccountMutation.mutateAsync();
            toast.success("Account deleted");
            navigate(ROUTES.HOME, { replace: true });
        } catch (error) {
            toast.error(
                getAuthErrorMessage(error, "Failed to delete account.", {
                    400: "Transfer ownership or delete your workspaces before deleting your account.",
                })
            );
        }
    };

    return (
        <Card className="border-destructive/50">
            <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>Irreversible and destructive account actions.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-between sm:items-center flex-col sm:flex-row gap-4">
                <div className="space-y-1">
                    <h4 className="font-medium text-sm">Delete Account</h4>
                    <p className="text-sm text-muted-foreground">
                        Permanently delete your account, personal recipes, and remove yourself from all workspaces.
                    </p>
                    {isBlockedByOwnership && (
                        <p className="text-xs text-destructive font-medium">
                            You currently own {ownedCount} {ownedCount === 1 ? "workspace" : "workspaces"}. Transfer ownership or delete {ownedCount === 1 ? "it" : "them"} first.
                        </p>
                    )}
                </div>

                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button
                            variant="destructive"
                            disabled={deleteAccountMutation.isPending || isBlockedByOwnership}
                            className="w-full sm:w-auto shrink-0 cursor-pointer"
                        >
                            {deleteAccountMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />
                            ) : (
                                <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                            )}
                            Delete Account
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. Your profile, personal recipes, and active sessions will be permanently removed.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeleteAccount} variant="destructive">
                                Delete Account
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardContent>
        </Card>
    );
}
