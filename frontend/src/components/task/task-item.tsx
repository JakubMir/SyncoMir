import {useState} from "react";
import {Checkbox} from "@/components/ui/checkbox";
import {Avatar, AvatarFallback} from "@/components/ui/avatar";
import {Button} from "@/components/ui/button";
import {Edit2, EllipsisVertical, Loader2, Trash2} from "lucide-react";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {taskSchema, type TaskValues} from "@/lib/validations/task-schema.ts";

import {useDeleteTask, useToggleTask, useUpdateTask} from "@/hooks/use-tasks";
import {cn, getInitials} from "@/lib/utils";
import {differenceInDays, format, isPast, isToday, isTomorrow, parseISO, startOfToday} from "date-fns";
import type {TaskResponse} from "@/types";
import InputField from "@/components/auth/input-field";
import AssigneePicker from "@/components/task/assignee-picker.tsx";
import DatePicker from "@/components/task/date-picker.tsx";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip.tsx";

interface TaskItemProps {
    task: TaskResponse & { description?: string | null };
    workspaceId: string;
    onEdit?: (task: TaskResponse) => void;
    compact?: boolean;
}

function TaskItem({task, workspaceId, onEdit, compact = false}: TaskItemProps) {
    const toggleMutation = useToggleTask(workspaceId);
    const deleteMutation = useDeleteTask(workspaceId);
    const updateMutation = useUpdateTask(workspaceId);

    const [isEditing, setIsEditing] = useState(false);

    const {register, handleSubmit, setValue, watch, reset, formState: {errors, isSubmitting}} = useForm<TaskValues>({
        resolver: zodResolver(taskSchema), values: {
            title: task.title,
            description: task.description || "",
            completed: task.completed,
            dueDate: task.dueDate || null,
            assigneeId: task.assignee?.id || null,
        }
    });

    const editDate = watch("dueDate");
    const editAssigneeId = watch("assigneeId");

    const onSave = async (values: TaskValues) => {
        try {
            // Block thread until result is saved - only simple fix I could come up with lol
            await updateMutation.mutateAsync({
                taskId: task.id, data: {
                    ...values, description: values.description?.trim() || null
                }
            });

            setIsEditing(false);
        } catch (error) {
            console.error("Failed to save task:", error);
        }
    };

    const handleCancel = () => {
        reset();
        setIsEditing(false);
    };

    const handleEditClick = () => {
        if (onEdit) {
            onEdit(task);
        } else {
            setIsEditing(true);
        }
    };

    const getDueDateConfig = (dateString?: string | null) => {
        if (!dateString) return null;
        // Parse YYYY-MM-DD in local time so western timezones do not shift dates back by 1 day
        const date = parseISO(dateString);
        const days = differenceInDays(date, startOfToday());

        if (isPast(date) && !isToday(date)) return {
            text: format(date, "d. M."), cls: "text-destructive", strip: "bg-destructive"
        };
        if (isToday(date)) return {text: "Today", cls: "text-destructive", strip: "bg-destructive"};
        if (isTomorrow(date)) return {text: "Tomorrow", cls: "text-amber-500", strip: "bg-amber-500"};
        if (days <= 3) return {text: format(date, "d. M."), cls: "text-amber-500", strip: "bg-amber-500"};
        return {text: format(date, "d. M."), cls: "text-muted-foreground", strip: ""};
    };

    const dateConfig = getDueDateConfig(task.dueDate);

    if (!task) return null; // If someone deletes task when current user is in edit mode

    // EDIT MODE
    if (isEditing) {
        return (<div className="bg-card w-full min-w-0 border rounded-xl p-4 shadow-sm ring-1 ring-border/50">
            <form onSubmit={handleSubmit(onSave)} className="flex flex-col gap-4">
                <div className="space-y-3">
                    <InputField
                        type="text"
                        label=""
                        registration={register("title")}
                        placeholder="Task title..."
                        error={errors.title}
                        minLength={1}
                        maxLength={50}
                        autoFocus
                    />
                    <InputField
                        label=""
                        registration={register("description")}
                        placeholder="Add description (optional)..."
                        error={errors.description}
                        maxLength={100}
                    />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto shrink-0">
                        <AssigneePicker
                            workspaceId={workspaceId}
                            value={editAssigneeId || null}
                            onChange={(id) => setValue("assigneeId", id)}
                            disabled={isSubmitting}
                        />
                        <DatePicker
                            value={editDate || null}
                            onChange={(date) => setValue("dueDate", date)}
                            disabled={isSubmitting}
                        />
                    </div>
                    <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto shrink-0">
                        <Button type="button" variant="ghost" size="sm" onClick={handleCancel} disabled={isSubmitting}
                                className="h-8 text-xs mobile-outline">Cancel</Button>
                        <Button type="submit" disabled={isSubmitting} size="sm"
                                className="h-8 text-xs primary-btn-text">{isSubmitting ?
                            <Loader2 className="w-3.5 h-3.5 animate-spin mr-2"/> : "Save"}</Button>
                    </div>
                </div>
            </form>
        </div>);
    }

    // READ MODE
    return (<div
        className={cn("group relative flex items-start gap-2.5 sm:gap-3 w-full min-w-0 rounded-xl border transition-colors duration-200", compact ? "p-2.5 bg-card/60 border-border/40" : "p-3.5 sm:p-4 bg-card border-border/50 hover:border-border hover:shadow-sm", task.completed ? "bg-muted/10 border-border/30" : "")}>
        {!task.completed && dateConfig?.strip && (
            <div className={cn("absolute left-0 top-3 bottom-3 w-1 rounded-r-full", dateConfig.strip)}/>)}

        <div className="flex items-center shrink-0 self-start h-6">
            <Checkbox
                checked={task.completed}
                aria-label={`Mark ${task.title} as completed`}
                onCheckedChange={() => toggleMutation.mutate(task.id)}
                disabled={toggleMutation.isPending}
                className="size-4.5 rounded-[5px]"
            />
        </div>

        <div className="flex-1 min-w-0">
            <span
                className={cn("font-medium leading-6 transition-colors block min-w-0 [overflow-wrap:anywhere]", compact ? "text-sm line-clamp-2" : "text-[15px]", task.completed ? "line-through text-muted-foreground" : "text-foreground")}>
                {task.title}
            </span>
            {task.description && (
                <p className={cn("text-muted-foreground leading-relaxed block min-w-0 [overflow-wrap:anywhere] mt-0.5", compact ? "text-xs line-clamp-1" : "text-sm line-clamp-2")}>
                    {task.description}
                </p>)}
            {compact && dateConfig && (<div className="flex items-center gap-2 mt-1">
                    <span
                        className={cn("text-[10px] font-medium px-1.5 py-0.2 rounded border bg-muted/30", dateConfig.cls)}>
                        {dateConfig.text}
                    </span>
                </div>)}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 self-start h-6">
            {!compact && !task.completed && dateConfig && (
                <span className={cn("text-xs font-medium px-2 py-0.5 rounded-md bg-muted/50 border", dateConfig.cls)}>
                    {dateConfig.text}
                </span>)}

            {task.assignee && (<Tooltip>
                        <TooltipTrigger asChild>
                            <Avatar className={cn("border border-border/50", compact ? "size-5" : "size-6")}>
                                <AvatarFallback
                                    className={cn("bg-muted text-muted-foreground font-medium", compact ? "text-[8px]" : "text-[10px]")}>
                                    {getInitials(task.assignee.name)}
                                </AvatarFallback>
                            </Avatar>
                        </TooltipTrigger>
                        <TooltipContent className="text-xs px-2 py-1">
                            {task.assignee.name}
                        </TooltipContent>
                    </Tooltip>)}

            {!task.completed && (<DropdownMenu>
                    <DropdownMenuTrigger
                        aria-label={`Task options for ${task.title}`}
                        className="flex items-center justify-center size-7 cursor-pointer hover:bg-muted/50 transition-colors rounded-lg text-muted-foreground hover:text-foreground">
                        <EllipsisVertical className="size-4" aria-hidden="true"/>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onClick={handleEditClick} className="cursor-pointer gap-2">
                            <Edit2 className="size-4"/> Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator/>
                        <DropdownMenuItem onClick={() => deleteMutation.mutate(task.id)}
                                          className="cursor-pointer gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive">
                            <Trash2 className="size-4"/> Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>)}
        </div>
    </div>);
}

export default TaskItem;