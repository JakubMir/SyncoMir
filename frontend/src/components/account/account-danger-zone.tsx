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
import { useAuthStore } from "@/store/authStore";
import type { User } from "@/types";
import { useTranslation } from "react-i18next";

export function AccountDangerZone({ user }: { user: User }) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { data: workspaces = [], isLoading: isWorkspacesLoading } = useWorkspaces();
    const deleteAccountMutation = useDeleteAccount();

    // Only shared workspaces owned by the user block deletion; solo workspaces are deleted automatically
    const ownedCount = workspaces.filter((ws) => ws.ownerId === user.id && (ws.memberCount ?? 1) > 1).length;
    const isBlockedByOwnership = ownedCount > 0;

    const handleDeleteAccount = async () => {
        try {
            await deleteAccountMutation.mutateAsync();
            toast.success(t("account.accountDeletedToast"));
            navigate(ROUTES.HOME, { replace: true });
            useAuthStore.getState().logout();
        } catch (error) {
            toast.error(
                getAuthErrorMessage(error, t("account.deleteAccountFailed"), {
                    400: t("account.transferOwnershipFirst"),
                })
            );
        }
    };

    return (
        <Card className="border-destructive/50">
            <CardHeader>
                <CardTitle className="text-destructive">{t("account.dangerZoneTitle")}</CardTitle>
                <CardDescription>{t("account.dangerZoneDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-between sm:items-center flex-col sm:flex-row gap-4">
                <div className="space-y-1">
                    <h4 className="font-medium text-sm">{t("account.deleteAccountTitle")}</h4>
                    <p className="text-sm text-muted-foreground">
                        {t("account.deleteAccountDesc")}
                    </p>
                    {isBlockedByOwnership && (
                        <p className="text-xs text-destructive font-medium">
                            {t("account.ownedWorkspacesWarning", { count: ownedCount })}
                        </p>
                    )}
                </div>

                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button
                            variant="destructive"
                            disabled={deleteAccountMutation.isPending || isWorkspacesLoading || isBlockedByOwnership}
                            className="w-full sm:w-auto shrink-0 cursor-pointer"
                        >
                            {deleteAccountMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />
                            ) : (
                                <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                            )}
                            {t("account.deleteAccountTitle")}
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>{t("account.deleteAccountDialogTitle")}</AlertDialogTitle>
                            <AlertDialogDescription>
                                {t("account.deleteAccountDialogDesc")}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeleteAccount} variant="destructive">
                                {t("account.deleteAccountTitle")}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardContent>
        </Card>
    );
}
