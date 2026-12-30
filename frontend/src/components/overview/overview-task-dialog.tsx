import React, { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import AssigneePicker from "@/components/task/assignee-picker";
import DatePicker from "@/components/task/date-picker";
import type { TaskResponse } from "@/types";
import { useTranslation } from "react-i18next";

interface OverviewTaskPayload {
    title: string;
    description: string | null;
    dueDate: string | null;
    assigneeId: string | null;
}

interface OverviewTaskDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: "create" | "edit";
    workspaceId: string;
    initialTask?: TaskResponse | null;
    headerSlot?: React.ReactNode;
    onSubmit: (payload: OverviewTaskPayload) => Promise<void>;
}

interface OverviewTaskFormProps {
    mode: "create" | "edit";
    workspaceId: string;
    initialTask?: TaskResponse | null;
    headerSlot?: React.ReactNode;
    onCancel: () => void;
    onSubmittingChange: (submitting: boolean) => void;
    onSubmit: (payload: OverviewTaskPayload) => Promise<void>;
}

// Mounted fresh on each open/task change via key — avoids useEffect state sync
function OverviewTaskForm({
    mode,
    workspaceId,
    initialTask,
    headerSlot,
    onCancel,
    onSubmittingChange,
    onSubmit,
}: OverviewTaskFormProps) {
    const { t } = useTranslation();
    const [title, setTitle] = useState(initialTask?.title ?? "");
    const [desc, setDesc] = useState(initialTask?.description ?? "");
    const [dueDate, setDueDate] = useState<string | null>(initialTask?.dueDate ?? null);
    const [assigneeId, setAssigneeId] = useState<string | null>(initialTask?.assignee?.id ?? null);
    const [prevWorkspaceId, setPrevWorkspaceId] = useState(workspaceId);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Reset assignee when target workspace changes in Group create mode
    if (prevWorkspaceId !== workspaceId) {
        setPrevWorkspaceId(workspaceId);
        setAssigneeId(null);
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || isSubmitting) return;

        try {
            setIsSubmitting(true);
            onSubmittingChange(true);
            await onSubmit({
                title: title.trim(),
                description: desc.trim() || null,
                dueDate,
                assigneeId,
            });
            onCancel();
        } finally {
            setIsSubmitting(false);
            onSubmittingChange(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {headerSlot}
            <Input
                placeholder={t("tasks.titlePlaceholder")}
                aria-label={t("tasks.titleAria")}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={50}
                disabled={isSubmitting}
                autoFocus
            />
            <Input
                placeholder={t("tasks.descriptionPlaceholder")}
                aria-label={t("tasks.descriptionAria")}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                maxLength={100}
                disabled={isSubmitting}
            />
            <div className="grid grid-cols-2 gap-2 pt-2">
                <AssigneePicker workspaceId={workspaceId} value={assigneeId} onChange={setAssigneeId} />
                <DatePicker value={dueDate} onChange={setDueDate} />
            </div>
            <DialogFooter className="pt-2">
                <Button type="button" variant="ghost" size="sm" disabled={isSubmitting} onClick={onCancel}>
                    {t("common.cancel")}
                </Button>
                <Button
                    type="submit"
                    size="sm"
                    disabled={!title.trim() || isSubmitting}
                    className="primary-btn-text"
                >
                    {mode === "create" ? t("tasks.createTaskButton") : t("common.saveChanges")}
                </Button>
            </DialogFooter>
        </form>
    );
}

function OverviewTaskDialog({
    open,
    onOpenChange,
    mode,
    workspaceId,
    initialTask,
    headerSlot,
    onSubmit,
}: OverviewTaskDialogProps) {
    const { t } = useTranslation();
    const [isSubmitting, setIsSubmitting] = useState(false);
    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next && isSubmitting) return;
                onOpenChange(next);
            }}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{mode === "create" ? t("tasks.addTaskTitle") : t("tasks.editTaskTitle")}</DialogTitle>
                    <DialogDescription>
                        {mode === "create" ? t("tasks.addTaskDesc") : t("tasks.editTaskDesc")}
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <OverviewTaskForm
                        key={`${mode}-${initialTask?.id ?? "new"}`}
                        mode={mode}
                        workspaceId={workspaceId}
                        initialTask={initialTask}
                        headerSlot={headerSlot}
                        onCancel={() => onOpenChange(false)}
                        onSubmittingChange={setIsSubmitting}
                        onSubmit={onSubmit}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

export default OverviewTaskDialog;
