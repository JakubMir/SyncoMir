import type { ReactNode } from "react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { groupSchema, type GroupValues } from "@/lib/validations/group-schema.ts";
import {
    WORKSPACE_COLORS,
    WORKSPACE_ICONS,
    type WorkspaceColorKey,
    type WorkspaceIconKey,
} from "@/config/icons/workspace-icons.ts";
import type { Workspace } from "@/types";
import { cn, hexWithOpacity, preventSubmitOnEnterKey } from "@/lib/utils.ts";
import InputField from "@/components/auth/input-field.tsx";
import { AppIcon } from "@/components/app-icon.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Button } from "@/components/ui/button.tsx";
import { DialogFooter } from "@/components/ui/dialog.tsx";

const DEFAULT_COLOR = Object.values(WORKSPACE_COLORS)[0];

interface GroupFormProps {
    mode: "create" | "edit";
    workspaces: Workspace[];
    initialValues?: GroupValues;
    onSubmit: (values: GroupValues) => Promise<void> | void;
    onCancel: () => void;
    footerLeading?: ReactNode;
    onLoadingChange?: (loading: boolean) => void;
}

export function GroupForm({
    mode,
    workspaces,
    initialValues,
    onSubmit,
    onCancel,
    footerLeading,
    onLoadingChange,
}: GroupFormProps) {
    const { t } = useTranslation();
    const [loading, setLoading] = useState(false);

    const defaultValues: GroupValues = initialValues ?? {
        name: "",
        icon: "HOUSE",
        color: "BLUE",
        shared: true,
        workspaceIds: [],
    };

    const {
        register,
        control,
        handleSubmit,
        setValue,
        formState: { errors },
    } = useForm<GroupValues>({
        resolver: zodResolver(groupSchema),
        defaultValues,
    });

    const isShared = useWatch({ control, name: "shared" });
    const selectedIds = useWatch({ control, name: "workspaceIds" }) ?? [];

    const selectedSet = new Set(selectedIds);

    const toggleWorkspace = (workspaceId: string) => {
        if (loading) return;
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

    const handleFormSubmit = async (values: GroupValues) => {
        try {
            setLoading(true);
            onLoadingChange?.(true);
            await onSubmit(values);
        } finally {
            setLoading(false);
            onLoadingChange?.(false);
        }
    };

    const canSubmit = !loading && selectedIds.length >= 2 && selectedIds.length <= 10;

    return (
        <form
            onSubmit={handleSubmit(handleFormSubmit)}
            onKeyDown={(e) => preventSubmitOnEnterKey(e)}
            className="space-y-5 min-w-0 w-full"
        >
            <div className="space-y-2 min-w-0">
                <InputField
                    label={t("groups.nameLabel")}
                    id="group-name"
                    type="text"
                    registration={register("name")}
                    error={errors.name}
                    minLength={1}
                    maxLength={50}
                    disabled={loading}
                    placeholder={t("groups.namePlaceholder")}
                />
            </div>

            <div className="space-y-2 min-w-0">
                <div className="flex items-center justify-between gap-2 min-w-0">
                    <Label className="text-sm truncate">{t("groups.workspacesLabel")}</Label>
                    <span
                        className={cn(
                            "text-xs font-medium shrink-0",
                            selectedIds.length >= 2 ? "text-primary" : "text-muted-foreground"
                        )}
                    >
                        {t("groups.selectedCount", { count: selectedIds.length, max: 10 })}
                    </span>
                </div>
                <div className="max-h-48 w-full min-w-0 overflow-y-auto overflow-x-hidden rounded-lg border border-border/70 divide-y divide-border/50">
                    {workspaces.map((ws) => {
                        const checked = selectedSet.has(ws.id);
                        const disabled = loading || (!checked && selectedIds.length >= 10);
                        const iconData =
                            WORKSPACE_ICONS[ws.icon as WorkspaceIconKey] || WORKSPACE_ICONS.HOUSE;
                        const colorData =
                            WORKSPACE_COLORS[ws.color as WorkspaceColorKey] ?? DEFAULT_COLOR;

                        return (
                            <label
                                key={ws.id}
                                className={cn(
                                    "flex items-center gap-3 px-3 py-2 text-sm cursor-pointer transition-colors hover:bg-muted/40 min-w-0 w-full",
                                    disabled && "opacity-50 cursor-not-allowed"
                                )}
                            >
                                <Checkbox
                                    checked={checked}
                                    disabled={disabled}
                                    onCheckedChange={() => toggleWorkspace(ws.id)}
                                />
                                <div
                                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
                                    style={{
                                        backgroundColor: hexWithOpacity(colorData, 0.12),
                                        borderColor: hexWithOpacity(colorData, 0.3),
                                    }}
                                >
                                    <AppIcon icon={iconData} className="h-3.5 w-3.5 text-foreground" />
                                </div>
                                <span className="flex-1 min-w-0 truncate font-medium">
                                    {ws.name}
                                </span>
                            </label>
                        );
                    })}
                </div>
                {errors.workspaceIds && (
                    <p className="text-xs text-destructive">{errors.workspaceIds.message}</p>
                )}
            </div>

            <div className="flex items-start justify-between gap-3 rounded-lg border border-border/70 bg-muted/20 p-3 min-w-0">
                <div className="space-y-0.5 min-w-0">
                    <Label htmlFor="group-shared" className="text-sm font-medium cursor-pointer">
                        {t("groups.sharedLabel")}
                    </Label>
                    <p
                        id="group-shared-desc"
                        className="text-xs text-muted-foreground leading-relaxed"
                    >
                        {t("groups.sharedDesc")}
                    </p>
                </div>
                <Switch
                    id="group-shared"
                    checked={Boolean(isShared)}
                    disabled={loading}
                    onCheckedChange={(val) => setValue("shared", val)}
                    aria-describedby="group-shared-desc"
                />
            </div>

            <DialogFooter className="sm:justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                    {footerLeading}
                    <Button type="button" variant="outline" disabled={loading} onClick={onCancel}>
                        {t("common.cancel")}
                    </Button>
                </div>

                <Button type="submit" disabled={!canSubmit} className="primary-btn-text">
                    {loading
                        ? t("common.saving")
                        : mode === "create"
                          ? t("groups.createButton")
                          : t("common.saveChanges")}
                </Button>
            </DialogFooter>
        </form>
    );
}
