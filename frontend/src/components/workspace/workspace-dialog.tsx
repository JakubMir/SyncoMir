import {workspaceSchema, type WorkspaceValues} from "@/lib/validations/workspace-schema.ts";
import {zodResolver} from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import {useState} from "react";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "../ui/dialog";
import {Label} from "@/components/ui/label.tsx";
import {
    WORKSPACE_COLORS, WORKSPACE_ICONS, type WorkspaceColorKey, type WorkspaceIconKey
} from "@/config/icons/workspace-icons.ts";
import {Button} from "@/components/ui/button.tsx";
import WorkspaceColorButton from "@/components/workspace/workspace-color-button.tsx";
import InputField from "@/components/auth/input-field.tsx";
import WorkspaceIconButton from "@/components/workspace/workspace-icon-button.tsx";
import {preventSubmitOnEnterKey} from "@/lib/utils.ts";
import {useTranslation} from "react-i18next";

type Props = {
    mode: "create" | "edit";
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialValues?: WorkspaceValues;
    onSubmit: (values: WorkspaceValues) => Promise<void> | void;
};

function WorkspaceDialog({
                             open, onOpenChange, mode = "create", initialValues, onSubmit,
                         }: Props) {
    const {t} = useTranslation();
    const [loading, setLoading] = useState(false);

    const {register, handleSubmit, setValue, watch, reset, formState: {errors}} = useForm<WorkspaceValues>({
        resolver: zodResolver(workspaceSchema),

        defaultValues: initialValues ?? {
            name: "", icon: "HOUSE", color: "BLUE",
        }
    });

    const selectedIcon = watch("icon");
    const selectedColor = watch("color");

    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen) {
            reset(initialValues ?? { name: "", icon: "HOUSE", color: "BLUE" });
        }
        onOpenChange(isOpen);
    };

    async function formSubmit(values: WorkspaceValues) {
        try {
            setLoading(true);

            await onSubmit(values);

            handleOpenChange(false);
        } finally {
            setLoading(false);
        }
    }

    return (<Dialog open={open} onOpenChange={handleOpenChange} modal={!loading}>
            <DialogContent className="sm:max-w-md"
                           onOpenAutoFocus={(e) => e.preventDefault()}
                           onCloseAutoFocus={(e) => e.preventDefault()}
                           onInteractOutside={() => {
                               setTimeout(() => { document.body.style.pointerEvents = ""; }, 0);
                           }}>
                <DialogHeader>
                    <DialogTitle>
                        {mode === "create" ? t("workspace.newWorkspace") : t("workspace.editWorkspace")}
                    </DialogTitle>

                    <DialogDescription>
                        {t("workspace.dialogDesc")}
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit(formSubmit)}
                    onKeyDown={(e) => preventSubmitOnEnterKey(e)}
                    className="space-y-6"
                >
                    <div className="space-y-2">
                        <InputField
                            label={t("workspace.nameLabel")}
                            id="name"
                            type="text"
                            registration={register("name")}
                            error={errors.name}
                            minLength={1}
                            maxLength={50}
                            placeholder={t("workspace.namePlaceholder")}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm">{t("workspace.iconLabel")}</Label>

                        <div className="grid grid-cols-6 gap-2">
                            {(Object.entries(WORKSPACE_ICONS) as [WorkspaceIconKey, (typeof WORKSPACE_ICONS)[WorkspaceIconKey]][]).map(([key, icon]) => (
                                <WorkspaceIconButton key={key} icon={icon}
                                                     selected={selectedIcon === key}
                                                     onClick={() => setValue("icon", key)}
                                />
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm">{t("workspace.colorLabel")}</Label>

                        <div className="flex flex-wrap gap-3">
                            {(Object.entries(WORKSPACE_COLORS) as [WorkspaceColorKey, string][]).map(([key, color]) => (
                                <WorkspaceColorButton key={key} color={color}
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
                            onClick={() => handleOpenChange(false)}
                        >
                            {t("common.cancel")}
                        </Button>

                        <Button type="submit" disabled={loading} className="primary-btn-text">
                            {loading ? t("common.saving") : mode === "create" ? t("workspace.createButton") : t("common.saveChanges")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>);
}

export default WorkspaceDialog;