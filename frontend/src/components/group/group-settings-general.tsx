import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import InputField from "@/components/auth/input-field.tsx";
import { AppIcon } from "@/components/app-icon.tsx";
import {
    WORKSPACE_COLORS,
    WORKSPACE_ICONS,
    type WorkspaceColorKey,
    type WorkspaceIconKey,
} from "@/config/icons/workspace-icons.ts";
import { groupSchema, type GroupValues } from "@/lib/validations/group-schema.ts";
import { useUpdateWorkspaceGroup } from "@/hooks/use-groups.ts";
import { cn, hexWithOpacity, preventSubmitOnEnterKey } from "@/lib/utils.ts";
import type { Workspace, WorkspaceGroup } from "@/types";

const DEFAULT_COLOR = Object.values(WORKSPACE_COLORS)[0];

interface GroupSettingsGeneralProps {
    group: WorkspaceGroup;
    workspaces: Workspace[];
    isOwner: boolean;
}

export function GroupSettingsGeneral({
    group,
    workspaces,
    isOwner,
}: GroupSettingsGeneralProps) {
    const { t } = useTranslation();
    const updateMutation = useUpdateWorkspaceGroup(group.id);

    const {
        register,
        control,
        handleSubmit,
        setValue,
        formState: { errors },
    } = useForm<GroupValues>({
        resolver: zodResolver(groupSchema),
        values: {
            name: group.name,
            icon: (group.icon as WorkspaceIconKey) || "HOUSE",
            color: (group.color as WorkspaceColorKey) || "BLUE",
            shared: group.shared,
            workspaceIds: group.workspaces.map((w) => w.id),
        },
        resetOptions: { keepDirtyValues: true },
        mode: "onSubmit",
    });

    const isShared = useWatch({ control, name: "shared" });
    const selectedIds = useWatch({ control, name: "workspaceIds" }) ?? [];
    const selectedSet = new Set(selectedIds);

    const displayedWorkspaces = isOwner ? workspaces : group.workspaces;

    const toggleWorkspace = (workspaceId: string) => {
        if (!isOwner) return;
        if (selectedSet.has(workspaceId)) {
            setValue(
                "workspaceIds",
                selectedIds.filter((id) => id !== workspaceId),
                { shouldValidate: true }
            );
            return;
        }
        if (selectedIds.length >= 10) return;
        setValue("workspaceIds", [...selectedIds, workspaceId], { shouldValidate: true });
    };

    const handleUpdate = async (values: GroupValues) => {
        try {
            await updateMutation.mutateAsync(values);
            toast.success(t("groups.updatedToast"));
        } catch {
            toast.error(t("groups.failedUpdate"));
        }
    };

    const canSubmit =
        isOwner && !updateMutation.isPending && selectedIds.length >= 2 && selectedIds.length <= 10;

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("groups.preferencesTitle")}</CardTitle>
                <CardDescription>
                    {isOwner ? t("groups.preferencesDesc") : t("groups.readOnlyNotice")}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={handleSubmit(handleUpdate)}
                    onKeyDown={(e) => preventSubmitOnEnterKey(e)}
                    className="space-y-6 min-w-0"
                >
                    <div className="space-y-2">
                        <InputField
                            label={t("groups.nameLabel")}
                            id="group-settings-name"
                            type="text"
                            registration={register("name")}
                            error={errors.name}
                            minLength={1}
                            maxLength={50}
                            disabled={!isOwner || updateMutation.isPending}
                        />
                    </div>

                    <div className="space-y-2 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                            <Label className="text-sm">{t("groups.workspacesLabel")}</Label>
                            {isOwner && (
                                <span
                                    className={cn(
                                        "text-xs font-medium shrink-0",
                                        selectedIds.length >= 2
                                            ? "text-primary"
                                            : "text-muted-foreground"
                                    )}
                                >
                                    {t("groups.selectedCount", {
                                        count: selectedIds.length,
                                        max: 10,
                                    })}
                                </span>
                            )}
                        </div>
                        <div className="max-h-56 w-full min-w-0 overflow-y-auto overflow-x-hidden rounded-lg border border-border/70 divide-y divide-border/50">
                            {displayedWorkspaces.map((ws) => {
                                const checked = selectedSet.has(ws.id);
                                const disabled =
                                    !isOwner ||
                                    updateMutation.isPending ||
                                    (!checked && selectedIds.length >= 10);
                                const iconData =
                                    WORKSPACE_ICONS[ws.icon as WorkspaceIconKey] ||
                                    WORKSPACE_ICONS.HOUSE;
                                const colorData =
                                    WORKSPACE_COLORS[ws.color as WorkspaceColorKey] ??
                                    DEFAULT_COLOR;

                                return (
                                    <label
                                        key={ws.id}
                                        className={cn(
                                            "flex items-center gap-3 px-3 py-2.5 text-sm transition-colors min-w-0 w-full",
                                            isOwner && !disabled
                                                ? "cursor-pointer hover:bg-muted/40"
                                                : "opacity-75 cursor-default"
                                        )}
                                    >
                                        {isOwner && (
                                            <Checkbox
                                                checked={checked}
                                                disabled={disabled}
                                                onCheckedChange={() => toggleWorkspace(ws.id)}
                                            />
                                        )}
                                        <div
                                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
                                            style={{
                                                backgroundColor: hexWithOpacity(colorData, 0.12),
                                                borderColor: hexWithOpacity(colorData, 0.3),
                                            }}
                                        >
                                            <AppIcon
                                                icon={iconData}
                                                className="h-3.5 w-3.5 text-foreground"
                                            />
                                        </div>
                                        <span className="flex-1 min-w-0 truncate font-medium">
                                            {ws.name}
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                        {errors.workspaceIds && (
                            <p className="text-xs text-destructive">
                                {errors.workspaceIds.message}
                            </p>
                        )}
                    </div>

                    <div className="flex items-start justify-between gap-4 rounded-lg border border-border/70 bg-muted/20 p-3.5 min-w-0">
                        <div className="space-y-0.5 min-w-0">
                            <Label
                                htmlFor="group-settings-shared"
                                className={cn(
                                    "text-sm font-medium",
                                    isOwner ? "cursor-pointer" : "cursor-default"
                                )}
                            >
                                {t("groups.sharedLabel")}
                            </Label>
                            <p
                                id="group-settings-shared-desc"
                                className="text-xs text-muted-foreground leading-relaxed"
                            >
                                {t("groups.sharedDesc")}
                            </p>
                        </div>
                        <Switch
                            id="group-settings-shared"
                            checked={Boolean(isShared)}
                            disabled={!isOwner || updateMutation.isPending}
                            onCheckedChange={(val) => setValue("shared", val)}
                            aria-describedby="group-settings-shared-desc"
                        />
                    </div>

                    {isOwner && (
                        <Button
                            type="submit"
                            disabled={!canSubmit}
                            className="primary-btn-text w-full sm:w-auto"
                        >
                            {updateMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />
                            ) : null}
                            {t("common.saveChanges")}
                        </Button>
                    )}
                </form>
            </CardContent>
        </Card>
    );
}
