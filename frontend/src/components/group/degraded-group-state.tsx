import { Link } from "react-router-dom";
import { ArrowLeft, Info, Layers, Settings2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useAuthStore } from "@/store/authStore.ts";
import { buildRoute, ROUTES } from "@/config/routes.ts";
import type { WorkspaceGroup } from "@/types";

interface DegradedGroupStateProps {
    group: WorkspaceGroup;
}

export function DegradedGroupState({ group }: DegradedGroupStateProps) {
    const { t } = useTranslation();
    const currentUserId = useAuthStore((state) => state.user?.id);

    const isOwner = !!currentUserId && group.ownerId === currentUserId;
    if (group.workspaces.length >= 2) {
        return null;
    }

    const settingsUrl = buildRoute.groupSettings(group.id);

    if (group.workspaces.length === 0) {
        return (
            <Card className="border-dashed border-2 shadow-none bg-transparent text-center max-w-lg mx-auto my-8">
                <CardHeader>
                    <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <Layers className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-lg">{t("groups.emptyGroupTitle")}</CardTitle>
                    <CardDescription>{t("groups.emptyGroupDesc")}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-center gap-2">
                    {isOwner ? (
                        <Button asChild className="primary-btn-text gap-1.5">
                            <Link to={settingsUrl}>
                                <Settings2 className="h-4 w-4" aria-hidden="true" />
                                {t("routes.groupSettings")}
                            </Link>
                        </Button>
                    ) : (
                        <Button asChild variant="outline" className="gap-1.5">
                            <Link to={ROUTES.DASHBOARD}>
                                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                {t("errors.backToDashboard")}
                            </Link>
                        </Button>
                    )}
                </CardContent>
            </Card>
        );
    }

    if (!isOwner) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-2 min-w-0">
                <Info className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{t("groups.singleWorkspaceBanner")}</span>
            </div>
            <Button asChild variant="outline" size="sm" className="h-7 text-xs gap-1.5">
                <Link to={settingsUrl}>
                    <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("routes.groupSettings")}
                </Link>
            </Button>
        </div>
    );
}
