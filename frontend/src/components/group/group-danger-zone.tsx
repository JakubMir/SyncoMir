import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.tsx";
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
} from "@/components/ui/alert-dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { ROUTES } from "@/config/routes.ts";
import { useDeleteWorkspaceGroup } from "@/hooks/use-groups.ts";
import type { WorkspaceGroup } from "@/types";

export function DeleteGroupDangerZone({ group }: { group: WorkspaceGroup }) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [dialogOpen, setDialogOpen] = useState(false);
    const deleteMutation = useDeleteWorkspaceGroup();

    const handleDelete = async (e: React.MouseEvent) => {
        e.preventDefault();
        if (deleteMutation.isPending) return;
        try {
            await deleteMutation.mutateAsync(group.id);
            setDialogOpen(false);
            toast.success(t("groups.deletedToast"));
            navigate(ROUTES.DASHBOARD, { replace: true });
        } catch {
            toast.error(t("groups.failedDelete"));
        }
    };

    return (
        <Card className="border-destructive/50">
            <CardHeader>
                <CardTitle className="text-destructive">{t("workspace.dangerZoneTitle")}</CardTitle>
                <CardDescription>{t("workspace.dangerZoneDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-between sm:items-center flex-col sm:flex-row gap-4">
                <div>
                    <h4 className="font-medium text-sm">{t("groups.deleteGroup")}</h4>
                    <p className="text-sm text-muted-foreground">{t("groups.deleteGroupDesc")}</p>
                </div>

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
                            className="w-full sm:w-auto shrink-0 cursor-pointer"
                        >
                            {deleteMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />
                            ) : (
                                <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                            )}
                            {t("groups.deleteGroup")}
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle className="truncate max-w-full">
                                {t("groups.deleteConfirmTitle", { name: group.name })}
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                {t("groups.deleteConfirmDesc")}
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
            </CardContent>
        </Card>
    );
}
