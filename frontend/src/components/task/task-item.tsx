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
import {differenceInDays, format, isPast, isToday, isTomorrow} from "date-fns";
import type {TaskResponse} from "@/types";
import InputField from "@/components/auth/input-field";
import AssigneePicker from "@/components/task/assignee-picker.tsx";
import DatePicker from "@/components/task/date-picker.tsx";
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from "@/components/ui/tooltip.tsx";

interface TaskItemProps {
    task: TaskResponse & { description?: string | null };
    workspaceId: string;
}

function TaskItem({task, workspaceId}: TaskItemProps) {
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
                taskId: task.id,
                data: {
                    ...values,
                    description: values.description?.trim() || null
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

    const getDueDateConfig = (dateString?: string | null) => {
        if (!dateString) return null;
        const date = new Date(dateString);
        const days = differenceInDays(date, new Date());

        if (isPast(date) && !isToday(date)) return {
            text: format(date, "d. M."), cls: "text-destructive", strip: "bg-destructive"
        };
        if (isToday(date)) return {text: "Today", cls: "text-destructive", strip: "bg-destructive"};
        if (isTomorrow(date)) return {text: "Tomorrow", cls: "text-amber-500", strip: "bg-amber-500"};
        if (days <= 3) return {text: format(date, "d. M."), cls: "text-amber-500", strip: "bg-amber-500"};
        return {text: format(date, "d. M."), cls: "text-muted-foreground", strip: ""};
    };

    const dateConfig = getDueDateConfig(task.dueDate);

    if(!task) return null; // If someone deletes task when current user is in edit mode

    // EDIT MODE
    if (isEditing) {
        return (<div className="bg-card border rounded-xl p-4 shadow-sm ring-1 ring-border/50">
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
                    <div className="flex items-center gap-2">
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
                    <div className="flex gap-2">
                        <Button type="button" variant="ghost" size="sm" onClick={handleCancel} disabled={isSubmitting}
                                className="h-8 text-xs">Cancel</Button>
                        <Button type="submit" disabled={isSubmitting} size="sm"
                                className="h-8 text-xs primary-btn-text">{isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" /> : "Save"}</Button>
                    </div>
                </div>
            </form>
        </div>);
    }

    // READ MODE
    return (<div
        className={cn("group relative flex items-center gap-4 p-4 rounded-xl border transition-all duration-200", task.completed ? "bg-muted/10 border-border/30" : "bg-card border-border/50 hover:border-border hover:shadow-sm")}>
        {!task.completed && dateConfig?.strip && (
            <div className={cn("absolute left-0 top-4 bottom-4 w-1 rounded-r-full", dateConfig.strip)}/>)}

        <Checkbox
            checked={task.completed}
            onCheckedChange={() => toggleMutation.mutate(task.id)}
            disabled={toggleMutation.isPending}
            className="mt-0.5 w-5 h-5 rounded-[6px]"
        />

        <div className="flex-1 min-w-0">
                <span
                    className={cn("text-[15px] font-medium leading-snug transition-colors break-all", task.completed ? "line-through text-muted-foreground" : "text-foreground")}>
                    {task.title}
                </span>
            {task.description && (<p className="mt-1 text-sm text-muted-foreground line-clamp-2 leading-relaxed break-all">
                {task.description}
            </p>)}
        </div>

        <div className="flex items-center gap-3 shrink-0">
            {!task.completed && dateConfig && (
                <span className={cn("text-xs font-medium px-2 py-1 rounded-md bg-muted/50 border", dateConfig.cls)}>
                        {dateConfig.text}
                    </span>)}

            {task.assignee && (<TooltipProvider delayDuration={300}>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Avatar className="w-8 h-8 border border-border/50">
                            <AvatarFallback className="text-xs bg-muted text-muted-foreground font-medium">
                                {getInitials(task.assignee.name)}
                            </AvatarFallback>
                        </Avatar>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs px-2 py-1">
                        {task.assignee.name}
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>)}

            {!task.completed && (<DropdownMenu>
                <DropdownMenuTrigger
                    className="flex items-center justify-center h-8 w-8 cursor-pointer hover:bg-muted/50 transition-colors rounded-lg">
                    <EllipsisVertical className="h-5 w-5"/>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem onClick={() => setIsEditing(true)} className="cursor-pointer gap-2">
                        <Edit2 className="w-4 h-4"/> Edit
                    </DropdownMenuItem>
                    <DropdownMenuSeparator/>
                    <DropdownMenuItem onClick={() => deleteMutation.mutate(task.id)}
                                      className="cursor-pointer gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive">
                        <Trash2 className="w-4 h-4"/> Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>)}
        </div>
    </div>);
}

export default TaskItem;