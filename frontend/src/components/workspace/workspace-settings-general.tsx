import {useForm, useWatch} from "react-hook-form";
import {toast} from "sonner";
import {workspaceSchema, type WorkspaceValues} from "@/lib/validations/workspace-schema.ts";
import {zodResolver} from "@hookform/resolvers/zod";
import {
    WORKSPACE_COLORS,
    WORKSPACE_ICONS,
    type WorkspaceColorKey,
    type WorkspaceIconKey
} from "@/config/icons/workspace-icons.ts";
import type {AppIconType, Workspace} from "@/types";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card.tsx";
import {Button} from "@/components/ui/button.tsx";
import {Loader2} from "lucide-react";
import {Label} from "@/components/ui/label.tsx";
import {preventSubmitOnEnterKey} from "@/lib/utils.ts";
import {useUpdateWorkspace} from "@/hooks/use-workspaces.ts";
import WorkspaceColorButton from "@/components/workspace/workspace-color-button.tsx";
import InputField from "@/components/auth/input-field.tsx";
import WorkspaceIconButton from "@/components/workspace/workspace-icon-button.tsx";
import {useTranslation} from "react-i18next";

function WorkspaceSettingsGeneral({workspace, isOwner}: {workspace: Workspace, isOwner: boolean}){
    const {t} = useTranslation();
    const {register, control, handleSubmit, setValue, formState: {errors}} = useForm<WorkspaceValues>({
        resolver: zodResolver(workspaceSchema),
        values: workspace ? {
            name: workspace.name,
            icon: (workspace.icon as WorkspaceIconKey) || "HOUSE",
            color: (workspace.color as WorkspaceColorKey) || "BLUE",
        } : undefined,
        resetOptions: { keepDirtyValues: true },
        mode: "onSubmit"
    });

    const selectedIcon = useWatch({control, name: "icon"});
    const selectedColor = useWatch({control, name: "color"});

    const updateMutation = useUpdateWorkspace(workspace.id!);

    const handleUpdate = async (values: WorkspaceValues) => {
        try {
            await updateMutation.mutateAsync(values);
            toast.success(t("workspace.preferencesUpdated"));
        } catch {
            toast.error(t("workspace.preferencesUpdateFailed"));
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("workspace.preferencesTitle")}</CardTitle>
                <CardDescription>{t("workspace.preferencesDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit(handleUpdate)}
                      onKeyDown={(e) => preventSubmitOnEnterKey(e)}
                      className="space-y-6">
                    <div className="space-y-2">
                        <InputField
                            label={t("workspace.nameLabel")}
                            id="name"
                            type="text"
                            registration={register("name")}
                            error={errors.name}
                            minLength={1}
                            maxLength={50}
                            disabled={!isOwner || updateMutation.isPending}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm">{t("workspace.iconLabel")}</Label>
                        <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
                            {(Object.entries(WORKSPACE_ICONS) as [WorkspaceIconKey, AppIconType][]).map(([key, icon]) => (
                                <WorkspaceIconButton key={key} disabled={!isOwner || updateMutation.isPending} icon={icon}
                                                     selected={selectedIcon === key}
                                                     onClick={() => setValue("icon", key)}
                                />
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm">{t("workspace.colorLabel")}</Label>
                        <div className="flex flex-wrap gap-2 sm:gap-3">
                            {(Object.entries(WORKSPACE_COLORS) as [WorkspaceColorKey, string][]).map(([key, color]) => (
                                <WorkspaceColorButton key={key} disabled={!isOwner || updateMutation.isPending} color={color}
                                                      selected={selectedColor === key}
                                                      onClick={() => setValue("color", key)}
                                />
                            ))}
                        </div>
                    </div>

                    <Button type="submit" disabled={!isOwner || updateMutation.isPending} className="primary-btn-text w-full sm:w-auto">
                        {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                        {t("common.saveChanges")}
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}

export default WorkspaceSettingsGeneral;