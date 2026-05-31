import {workspaceSchema, type WorkspaceValues} from "@/lib/validations/workspace-schema.ts";
import { zodResolver } from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import {useState} from "react";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "../ui/dialog";
import {Label} from "@/components/ui/label.tsx";
import {Input} from "@/components/ui/input.tsx";
import {
    WORKSPACE_COLORS,
    WORKSPACE_ICONS,
    type WorkspaceColorKey,
    type WorkspaceIconKey
} from "@/config/icons/workspace-icons.ts";
import {cn} from "@/lib/utils.ts";
import {AppIcon} from "@/components/app-icon.tsx";
import {Button} from "@/components/ui/button.tsx";

type Props = {
    mode: "create" | "edit";
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialValues?: WorkspaceValues;
    onSubmit: (values: WorkspaceValues) => Promise<void> | void;
};

function WorkspaceDialog({
                                    open,
                                    onOpenChange,
                                    mode = "create",
                                    initialValues,
                                    onSubmit,
                                }: Props) {
    const [loading, setLoading] = useState(false);

    const form = useForm<WorkspaceValues>({
        resolver: zodResolver(workspaceSchema),

        defaultValues: initialValues ?? {
            name: "",
            icon: "HOUSE",
            color: "BLUE",
        },
    });

    const selectedIcon = form.watch("icon");
    const selectedColor = form.watch("color");

    async function handleSubmit(values: WorkspaceValues) {
        try {
            setLoading(true);

            await onSubmit(values);

            onOpenChange(false);
            form.reset();
        } finally {
            setLoading(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange} modal={!loading}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {mode === "create" ? "New workspace" : "Edit workspace"}
                    </DialogTitle>

                    <DialogDescription>
                        Household, event, project — anything.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={form.handleSubmit(handleSubmit)}
                    className="space-y-6"
                >
                    <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>

                        <Input
                            id="name"
                            placeholder="Birthday party..."
                            {...form.register("name")}
                        />

                        {form.formState.errors.name && (
                            <p className="text-sm text-destructive">
                                {form.formState.errors.name.message}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label>Icon</Label>

                        <div className="grid grid-cols-6 gap-2">
                            {(
                                Object.entries(WORKSPACE_ICONS) as [
                                    WorkspaceIconKey,
                                    (typeof WORKSPACE_ICONS)[WorkspaceIconKey]
                                ][]
                            ).map(([key, icon]) => {
                                const isSelected = selectedIcon === key;

                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => form.setValue("icon", key)}
                                        className={cn(
                                            "flex items-center justify-center rounded-xl border p-2 transition cursor-pointer",
                                            "hover:bg-accent",
                                            isSelected &&
                                            "border-primary bg-primary/10 ring-2 ring-primary"
                                        )}
                                    >
                                        <AppIcon
                                            icon={icon}
                                            className="text-2xl"
                                        />
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Color</Label>

                        <div className="flex flex-wrap gap-3">
                            {(
                                Object.entries(WORKSPACE_COLORS) as [
                                    WorkspaceColorKey,
                                    string
                                ][]
                            ).map(([key, color]) => {
                                const isSelected = selectedColor === key;

                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onClick={() => form.setValue("color", key)}
                                        className={cn(
                                            "h-8 w-8 rounded-full border-2 transition cursor-pointer",
                                            isSelected
                                                ? "ring-2 ring-offset-2 ring-primary"
                                                : "border-transparent"
                                        )}
                                        style={{
                                            backgroundColor: color,
                                        }}
                                    />
                                );
                            })}
                        </div>
                    </div>

                    <DialogFooter className="sm:justify-between">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>

                        <Button type="submit" disabled={loading} className="primary-btn-text">
                            {loading
                                ? "Saving..."
                                : mode === "create"
                                    ? "Create workspace"
                                    : "Save changes"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default WorkspaceDialog;