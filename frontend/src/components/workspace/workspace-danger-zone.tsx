import { useState, type ReactNode } from "react";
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
import { useTranslation } from "react-i18next";

interface DangerZoneCardProps {
    actionTitle: string;
    actionDescription: string;
    children: ReactNode;
}

function DangerZoneCard({ actionTitle, actionDescription, children }: DangerZoneCardProps) {
    const { t } = useTranslation();
    return (
        <Card className="border-destructive/50">
            <CardHeader>
                <CardTitle className="text-destructive">{t("workspace.dangerZoneTitle")}</CardTitle>
                <CardDescription>{t("workspace.dangerZoneDesc")}</CardDescription>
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
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [dialogOpen, setDialogOpen] = useState(false);
    const deleteMutation = useDeleteWorkspace();

    const handleDelete = async (e: React.MouseEvent) => {
        e.preventDefault();
        if (deleteMutation.isPending) return;
        try {
            await deleteMutation.mutateAsync(workspace.id!);
            setDialogOpen(false);
            navigate(ROUTES.DASHBOARD, { replace: true });
        } catch {
            toast.error(t("workspace.deleteWorkspaceFailed"));
        }
    };

    return (
        <DangerZoneCard
            actionTitle={t("workspace.deleteWorkspaceTitle")}
            actionDescription={t("workspace.deleteWorkspaceDesc")}
        >
            <AlertDialog
                open={dialogOpen}
                onOpenChange={(next) => {
                    if (deleteMutation.isPending) return;
                    setDialogOpen(next);
                }}
            >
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
                        {t("workspace.deleteWorkspaceTitle")}
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="truncate max-w-full">
                            {t("workspace.deleteWorkspaceConfirmTitle", { name: workspace.name })}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {t("workspace.deleteWorkspaceConfirmDesc")}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleteMutation.isPending}>{t("common.cancel")}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} disabled={deleteMutation.isPending} variant="destructive">
                            {deleteMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />}
                            {t("common.delete")}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </DangerZoneCard>
    );
}

/** Explicit Danger Zone variant for non-owner members (leaving workspace). */
export function LeaveWorkspaceDangerZone({ workspace }: { workspace: Workspace }) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [dialogOpen, setDialogOpen] = useState(false);
    const currentUser = useAuthStore((state) => state.user);
    const removeMembersMutation = useRemoveMembers(workspace.id!);

    const handleLeaveWorkspace = async (e: React.MouseEvent) => {
        e.preventDefault();
        if (!currentUser?.email || removeMembersMutation.isPending) return;
        try {
            await removeMembersMutation.mutateAsync([currentUser.email]);
            setDialogOpen(false);
            navigate(ROUTES.DASHBOARD, { replace: true });
        } catch {
            toast.error(t("workspace.leaveWorkspaceFailed"));
        }
    };

    return (
        <DangerZoneCard
            actionTitle={t("workspace.leaveWorkspaceTitle")}
            actionDescription={t("workspace.leaveWorkspaceDesc")}
        >
            <AlertDialog
                open={dialogOpen}
                onOpenChange={(next) => {
                    if (removeMembersMutation.isPending) return;
                    setDialogOpen(next);
                }}
            >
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
                        {t("workspace.leaveWorkspaceTitle")}
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t("workspace.leaveWorkspaceConfirmTitle")}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t("workspace.leaveWorkspaceConfirmDesc", { name: workspace.name })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={removeMembersMutation.isPending}>{t("common.cancel")}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleLeaveWorkspace} disabled={removeMembersMutation.isPending} variant="destructive">
                            {removeMembersMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />}
                            {t("workspace.leaveButton")}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </DangerZoneCard>
    );
}
