import React, {useEffect, useState} from "react";
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import AssigneePicker from "@/components/task/assignee-picker";
import DatePicker from "@/components/task/date-picker";
import type {TaskResponse} from "@/types";

interface OverviewTaskDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: "create" | "edit";
    workspaceId: string;
    initialTask?: TaskResponse | null;
    onSubmit: (payload: {
        title: string; description: string | null; dueDate: string | null; assigneeId: string | null;
    }) => Promise<void>;
}

function OverviewTaskDialog({
                                open, onOpenChange, mode, workspaceId, initialTask, onSubmit,
                            }: OverviewTaskDialogProps) {
    const [title, setTitle] = useState("");
    const [desc, setDesc] = useState("");
    const [dueDate, setDueDate] = useState<string | null>(null);
    const [assigneeId, setAssigneeId] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setTitle(initialTask?.title ?? "");
            setDesc(initialTask?.description ?? "");
            setDueDate(initialTask?.dueDate ?? null);
            setAssigneeId(initialTask?.assignee?.id ?? null);
        }
    }, [open, initialTask]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || isSubmitting) return;

        try {
            setIsSubmitting(true);
            await onSubmit({
                title: title.trim(), description: desc.trim() || null, dueDate, assigneeId,
            });
            onOpenChange(false);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (<Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{mode === "create" ? "Add Task" : "Edit Task"}</DialogTitle>
                    <DialogDescription>
                        {mode === "create" ? "Add a new task to your workspace." : "Update task details."}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-2">
                    <Input
                        placeholder="Task title..."
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        maxLength={50}
                        autoFocus
                    />
                    <Input
                        placeholder="Description (optional)..."
                        value={desc}
                        onChange={(e) => setDesc(e.target.value)}
                        maxLength={100}
                    />
                    <div className="grid grid-cols-2 gap-2 pt-2">
                        <AssigneePicker
                            workspaceId={workspaceId}
                            value={assigneeId}
                            onChange={setAssigneeId}
                        />
                        <DatePicker
                            value={dueDate}
                            onChange={setDueDate}
                        />
                    </div>
                    <DialogFooter className="pt-2">
                        <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={!title.trim() || isSubmitting}
                                className="primary-btn-text">
                            {mode === "create" ? "Create Task" : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>);
}

export default OverviewTaskDialog;