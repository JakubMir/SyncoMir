import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Layers } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Button } from "@/components/ui/button.tsx";
import InputField from "@/components/auth/input-field.tsx";
import WorkspaceIconButton from "@/components/workspace/workspace-icon-button.tsx";
import WorkspaceColorButton from "@/components/workspace/workspace-color-button.tsx";
import { GroupForm } from "@/components/group/group-form.tsx";
import {
    WORKSPACE_COLORS,
    WORKSPACE_ICONS,
    type WorkspaceColorKey,
    type WorkspaceIconKey,
} from "@/config/icons/workspace-icons.ts";
import { workspaceSchema, type WorkspaceValues } from "@/lib/validations/workspace-schema.ts";
import type { GroupValues } from "@/lib/validations/group-schema.ts";
import type { Workspace } from "@/types";
import { preventSubmitOnEnterKey } from "@/lib/utils.ts";

interface CreateEntityDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    workspaces: Workspace[];
    onCreateWorkspace: (values: WorkspaceValues) => Promise<void>;
    onCreateGroup: (values: GroupValues) => Promise<void>;
}

export function CreateEntityDialog({
    open,
    onOpenChange,
    workspaces,
    onCreateWorkspace,
    onCreateGroup,
}: CreateEntityDialogProps) {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<"workspace" | "group">("workspace");
    const [loading, setLoading] = useState(false);

    const {
        register,
        control,
        handleSubmit,
        setValue,
        reset,
        formState: { errors },
    } = useForm<WorkspaceValues>({
        resolver: zodResolver(workspaceSchema),
        defaultValues: { name: "", icon: "HOUSE", color: "BLUE" },
    });

    const selectedIcon = useWatch({ control, name: "icon" });
    const selectedColor = useWatch({ control, name: "color" });

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen && loading) return;
        if (!isOpen) {
            reset({ name: "", icon: "HOUSE", color: "BLUE" });
            setActiveTab("workspace");
        }
        onOpenChange(isOpen);
    };

    const submitWorkspace = async (values: WorkspaceValues) => {
        if (loading) return;
        try {
            setLoading(true);
            await onCreateWorkspace(values);
            reset({ name: "", icon: "HOUSE", color: "BLUE" });
            setActiveTab("workspace");
            onOpenChange(false);
        } finally {
            setLoading(false);
        }
    };

    const submitGroup = async (values: GroupValues) => {
        if (loading) return;
        await onCreateGroup(values);
        reset({ name: "", icon: "HOUSE", color: "BLUE" });
        setActiveTab("workspace");
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent
                className="sm:max-w-md max-h-[90vh] overflow-y-auto overflow-x-hidden"
                onOpenAutoFocus={(e) => e.preventDefault()}
                onCloseAutoFocus={(e) => e.preventDefault()}
                onInteractOutside={(e) => {
                    if (loading) {
                        e.preventDefault();
                        return;
                    }
                    setTimeout(() => {
                        document.body.style.pointerEvents = "";
                    }, 0);
                }}
                onEscapeKeyDown={(e) => {
                    if (loading) e.preventDefault();
                }}
            >
                <DialogHeader className="min-w-0">
                    <DialogTitle>
                        {activeTab === "workspace"
                            ? t("workspace.newWorkspace")
                            : t("groups.newGroupTitle")}
                    </DialogTitle>
                    <DialogDescription>
                        {activeTab === "workspace"
                            ? t("workspace.dialogDesc")
                            : t("groups.newGroupDesc")}
                    </DialogDescription>
                </DialogHeader>

                <Tabs
                    value={activeTab}
                    onValueChange={(val) => {
                        if (loading) return;
                        setActiveTab(val as "workspace" | "group");
                    }}
                    className="w-full min-w-0"
                >
                    <TabsList className="grid w-full grid-cols-2 mb-4">
                        <TabsTrigger value="workspace" disabled={loading}>{t("groups.tabWorkspace")}</TabsTrigger>
                        <TabsTrigger value="group" disabled={loading}>{t("groups.tabGroup")}</TabsTrigger>
                    </TabsList>

                    <TabsContent value="workspace" className="mt-0 min-w-0">
                        <form
                            onSubmit={handleSubmit(submitWorkspace)}
                            onKeyDown={(e) => preventSubmitOnEnterKey(e)}
                            className="space-y-5 min-w-0 w-full"
                        >
                            <div className="space-y-2">
                                <InputField
                                    label={t("workspace.nameLabel")}
                                    id="create-workspace-name"
                                    type="text"
                                    registration={register("name")}
                                    error={errors.name}
                                    minLength={1}
                                    maxLength={50}
                                    disabled={loading}
                                    placeholder={t("workspace.namePlaceholder")}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="text-sm">{t("workspace.iconLabel")}</Label>
                                <div className="grid grid-cols-6 gap-2">
                                    {(
                                        Object.entries(WORKSPACE_ICONS) as [
                                            WorkspaceIconKey,
                                            (typeof WORKSPACE_ICONS)[WorkspaceIconKey],
                                        ][]
                                    ).map(([key, icon]) => (
                                        <WorkspaceIconButton
                                            key={key}
                                            icon={icon}
                                            disabled={loading}
                                            selected={selectedIcon === key}
                                            onClick={() => setValue("icon", key)}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-sm">{t("workspace.colorLabel")}</Label>
                                <div className="flex flex-wrap gap-3">
                                    {(
                                        Object.entries(WORKSPACE_COLORS) as [
                                            WorkspaceColorKey,
                                            string,
                                        ][]
                                    ).map(([key, color]) => (
                                        <WorkspaceColorButton
                                            key={key}
                                            color={color}
                                            disabled={loading}
                                            selected={selectedColor === key}
                                            onClick={() => setValue("color", key)}
                                        />
                                    ))}
                                </div>
                            </div>

                            <DialogFooter className="sm:justify-between">
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={loading}
                                    onClick={() => handleOpenChange(false)}
                                >
                                    {t("common.cancel")}
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="primary-btn-text"
                                >
                                    {loading
                                        ? t("common.saving")
                                        : t("workspace.createButton")}
                                </Button>
                            </DialogFooter>
                        </form>
                    </TabsContent>

                    <TabsContent value="group" className="mt-0 min-w-0">
                        {workspaces.length < 2 ? (
                            <div className="rounded-xl border border-dashed border-border p-6 text-center space-y-4">
                                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                                    <Layers className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <div className="space-y-1.5">
                                    <h3 className="text-sm font-semibold">
                                        {t("groups.needMoreWorkspacesTitle")}
                                    </h3>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        {t("groups.needMoreWorkspacesDesc", {
                                            current: workspaces.length,
                                        })}
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    onClick={() => setActiveTab("workspace")}
                                    className="primary-btn-text"
                                >
                                    {t("groups.switchToWorkspace")}
                                </Button>
                            </div>
                        ) : (
                            <GroupForm
                                mode="create"
                                workspaces={workspaces}
                                onSubmit={submitGroup}
                                onCancel={() => handleOpenChange(false)}
                                onLoadingChange={setLoading}
                            />
                        )}
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}
