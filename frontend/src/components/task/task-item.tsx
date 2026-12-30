import type { KeyboardEvent, ReactNode } from "react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit2, EllipsisVertical, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { differenceInDays, format, isPast, isToday, isTomorrow, parseISO, startOfToday, type Locale } from "date-fns";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { getDateFnsLocale } from "@/i18n";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import InputField from "@/components/auth/input-field";
import AssigneePicker from "@/components/task/assignee-picker";
import DatePicker from "@/components/task/date-picker";
import { useDeleteTask, useToggleTask, useUpdateTask } from "@/hooks/use-tasks";
import { useCopyTaskToWorkspace } from "@/hooks/use-copy-to-workspace";
import {
    CopyToWorkspaceDialog,
    CopyToWorkspaceMenuItem,
} from "@/components/workspace/copy-to-workspace-action";
import { useTheme } from "@/components/theme-context";
import { cn, getInitials } from "@/lib/utils";
import { taskSchema, type TaskValues } from "@/lib/validations/task-schema";
import type { TaskResponse } from "@/types";

type TaskWithDescription = TaskResponse & { description?: string | null };

interface DueDateConfig {
    text: string;
    cls: string;
    strip: string;
}

function getDueDateConfig(dateString: string | null | undefined, t: TFunction, locale: Locale, isCzech: boolean): DueDateConfig | null {
    if (!dateString) return null;
    // Parse YYYY-MM-DD in local time so western timezones do not shift dates back by 1 day
    const date = parseISO(dateString);
    const days = differenceInDays(date, startOfToday());
    const shortFormat = isCzech ? "d. M." : "MMM d";

    if (isPast(date) && !isToday(date)) {
        return { text: format(date, shortFormat, { locale }), cls: "text-destructive", strip: "bg-destructive" };
    }
    if (isToday(date)) {
        return { text: t("common.today"), cls: "text-destructive", strip: "bg-destructive" };
    }
    if (isTomorrow(date)) {
        return { text: t("common.tomorrow"), cls: "text-amber-500", strip: "bg-amber-500" };
    }
    if (days <= 3) {
        return { text: format(date, shortFormat, { locale }), cls: "text-amber-500", strip: "bg-amber-500" };
    }
    return { text: format(date, shortFormat, { locale }), cls: "text-muted-foreground", strip: "" };
}

interface TaskInlineEditFormProps {
    task: TaskWithDescription;
    workspaceId: string;
    onClose: () => void;
}

// Mounted only while editing so read-only rows do not allocate react-hook-form state
function TaskInlineEditForm({ task, workspaceId, onClose }: TaskInlineEditFormProps) {
    const { t } = useTranslation();
    const updateMutation = useUpdateTask(workspaceId);
    const {
        register,
        control,
        handleSubmit,
        setValue,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<TaskValues>({
        resolver: zodResolver(taskSchema),
        values: {
            title: task.title,
            description: task.description || "",
            completed: task.completed,
            dueDate: task.dueDate || null,
            assigneeId: task.assignee?.id || null,
        },
        resetOptions: { keepDirtyValues: true },
    });

    const editDate = useWatch({ control, name: "dueDate" });
    const editAssigneeId = useWatch({ control, name: "assigneeId" });

    const onSave = async (values: TaskValues) => {
        try {
            await updateMutation.mutateAsync({
                taskId: task.id,
                data: {
                    ...values,
                    description: values.description?.trim() || null,
                },
            });
            onClose();
        } catch (error) {
            console.error("Failed to save task:", error);
            toast.error(t("tasks.failedUpdate"));
        }
    };

    const handleCancel = () => {
        reset();
        onClose();
    };

    return (
        <div className="bg-card w-full min-w-0 border rounded-xl p-4 shadow-sm ring-1 ring-border/50">
            <form onSubmit={handleSubmit(onSave)} className="flex flex-col gap-4">
                <div className="space-y-3">
                    <InputField
                        type="text"
                        label=""
                        registration={register("title")}
                        placeholder={t("tasks.titlePlaceholder")}
                        error={errors.title}
                        minLength={1}
                        maxLength={50}
                        disabled={isSubmitting}
                        autoFocus
                    />
                    <InputField
                        label=""
                        registration={register("description")}
                        placeholder={t("tasks.descriptionPlaceholder")}
                        error={errors.description}
                        maxLength={100}
                        disabled={isSubmitting}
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
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleCancel}
                            disabled={isSubmitting}
                            className="h-8 text-xs mobile-outline"
                        >
                            {t("common.cancel")}
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            size="sm"
                            className="h-8 text-xs primary-btn-text"
                        >
                            {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" /> : t("common.save")}
                        </Button>
                    </div>
                </div>
            </form>
        </div>
    );
}

interface TaskActionsMenuProps {
    task: TaskWithDescription;
    workspaceId: string;
    onEdit: () => void;
    onDelete: () => void;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    align?: "start" | "end";
    disabled?: boolean;
}

function TaskActionsMenu({
    task,
    workspaceId,
    onEdit,
    onDelete,
    open,
    onOpenChange,
    align = "end",
    disabled = false,
}: TaskActionsMenuProps) {
    const { t } = useTranslation();
    const [isCopyOpen, setIsCopyOpen] = useState(false);
    const copyMutation = useCopyTaskToWorkspace();
    const isBusy = disabled || copyMutation.isPending;

    return (
        <>
            <DropdownMenu open={open} onOpenChange={onOpenChange}>
                <DropdownMenuTrigger
                    disabled={isBusy}
                    aria-label={t("tasks.optionsAria", { title: task.title })}
                    className="flex items-center justify-center size-7 cursor-pointer hover:bg-muted/50 transition-colors rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-50 disabled:pointer-events-none"
                >
                    <EllipsisVertical className="size-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align={align} className="min-w-44 max-w-60">
                    <DropdownMenuItem onClick={onEdit} disabled={isBusy} className="cursor-pointer gap-2">
                        <Edit2 className="size-4" /> {t("common.edit")}
                    </DropdownMenuItem>
                    <CopyToWorkspaceMenuItem
                        currentWorkspaceId={workspaceId}
                        disabled={isBusy}
                        onCopyDirect={(targetWorkspace) =>
                            copyMutation.mutate({ targetWorkspace, task })
                        }
                        onOpenPicker={() => setIsCopyOpen(true)}
                    />
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        onClick={onDelete}
                        disabled={isBusy}
                        className="cursor-pointer gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                    >
                        <Trash2 className="size-4" /> {t("common.delete")}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <CopyToWorkspaceDialog
                open={isCopyOpen}
                onOpenChange={setIsCopyOpen}
                currentWorkspaceId={workspaceId}
                itemLabel={task.title}
                isPending={copyMutation.isPending}
                onSelectWorkspace={(targetWorkspace) =>
                    copyMutation.mutate({ targetWorkspace, task })
                }
            />
        </>
    );
}

interface TaskAssigneeAvatarProps {
    name: string;
    sizeClass: string;
    textClass: string;
}

function TaskAssigneeAvatar({ name, sizeClass, textClass }: TaskAssigneeAvatarProps) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Avatar className={cn("border border-border/50", sizeClass)}>
                    <AvatarFallback className={cn("bg-muted text-muted-foreground font-medium", textClass)}>
                        {getInitials(name)}
                    </AvatarFallback>
                </Avatar>
            </TooltipTrigger>
            <TooltipContent className="text-xs px-2 py-1">{name}</TooltipContent>
        </Tooltip>
    );
}

interface TaskItemProps {
    task: TaskWithDescription;
    workspaceId: string;
    workspaceBadge?: ReactNode;
}

/** Standard task list item with inline editing. */
export function TaskItem({ task, workspaceId, workspaceBadge }: TaskItemProps) {
    const { t, i18n } = useTranslation();
    const { controlsSide, tapItemToAct } = useTheme();
    const toggleMutation = useToggleTask(workspaceId);
    const deleteMutation = useDeleteTask(workspaceId);
    const [isEditing, setIsEditing] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    if (!task) return null;
    if (isEditing) {
        return <TaskInlineEditForm task={task} workspaceId={workspaceId} onClose={() => setIsEditing(false)} />;
    }

    const dateConfig = getDueDateConfig(task.dueDate, t, getDateFnsLocale(i18n.language), i18n.language.startsWith("cs"));
    const isRight = controlsSide === "right";
    const isRowBusy = toggleMutation.isPending || deleteMutation.isPending;
    const canTapBody = tapItemToAct && !task.completed && !isRowBusy;

    const handleBodyKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (!canTapBody) return;
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setMenuOpen(true);
        }
    };

    const checkboxSlot = (
        <div className="flex items-center shrink-0 self-start h-6">
            <Checkbox
                checked={task.completed}
                aria-label={t("tasks.markCompletedAria", { title: task.title })}
                onCheckedChange={() => toggleMutation.mutate(task.id)}
                disabled={isRowBusy}
                className="size-4.5 rounded-[5px]"
            />
        </div>
    );

    const actionsMenu = !task.completed ? (
        <TaskActionsMenu
            task={task}
            workspaceId={workspaceId}
            onEdit={() => setIsEditing(true)}
            onDelete={() => deleteMutation.mutate(task.id)}
            open={menuOpen}
            onOpenChange={setMenuOpen}
            align={isRight ? "start" : "end"}
            disabled={isRowBusy}
        />
    ) : null;

    return (
        <div
            className={cn(
                "group relative flex items-start gap-2.5 sm:gap-3 w-full min-w-0 rounded-xl border transition-colors duration-200 p-3.5 sm:p-4 bg-card border-border/50 hover:border-border hover:shadow-sm",
                task.completed && "bg-muted/10 border-border/30"
            )}
        >
            {!task.completed && dateConfig?.strip && (
                <div className={cn("absolute left-0 top-3 bottom-3 w-1 rounded-r-full", dateConfig.strip)} />
            )}

            {isRight ? (
                actionsMenu && (
                    <div className="flex items-center shrink-0 self-start h-6">
                        {actionsMenu}
                    </div>
                )
            ) : (
                checkboxSlot
            )}

            <div
                className={cn(
                    "flex-1 min-w-0",
                    canTapBody && "cursor-pointer select-none rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                )}
                role={canTapBody ? "button" : undefined}
                tabIndex={canTapBody ? 0 : undefined}
                aria-label={canTapBody ? t("tasks.optionsAria", { title: task.title }) : undefined}
                onClick={canTapBody ? () => setMenuOpen(true) : undefined}
                onKeyDown={canTapBody ? handleBodyKeyDown : undefined}
            >
                <span
                    className={cn(
                        "font-medium leading-6 transition-colors block min-w-0 [overflow-wrap:anywhere] text-[0.9375rem]",
                        task.completed ? "line-through text-muted-foreground" : "text-foreground"
                    )}
                >
                    {task.title}
                </span>
                {task.description && (
                    <p className="text-muted-foreground leading-relaxed min-w-0 [overflow-wrap:anywhere] mt-0.5 text-sm line-clamp-2">
                        {task.description}
                    </p>
                )}
                {workspaceBadge && <div className="mt-1.5">{workspaceBadge}</div>}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 self-start h-6">
                {!task.completed && dateConfig && (
                    <span className={cn("text-xs font-medium px-2 py-0.5 rounded-md bg-muted/50 border", dateConfig.cls)}>
                        {dateConfig.text}
                    </span>
                )}

                {task.assignee && (
                    <TaskAssigneeAvatar name={task.assignee.name} sizeClass="size-6" textClass="text-[0.625rem]" />
                )}

                {isRight ? checkboxSlot : actionsMenu}
            </div>
        </div>
    );
}

interface CompactTaskItemProps {
    task: TaskWithDescription;
    workspaceId: string;
    onEdit: (task: TaskResponse) => void;
    workspaceBadge?: ReactNode;
}

/** Compact overview card task item (delegates editing to an external dialog, zero form overhead). */
export function CompactTaskItem({ task, workspaceId, onEdit, workspaceBadge }: CompactTaskItemProps) {
    const { t, i18n } = useTranslation();
    const { controlsSide, tapItemToAct } = useTheme();
    const toggleMutation = useToggleTask(workspaceId);
    const deleteMutation = useDeleteTask(workspaceId);
    const [menuOpen, setMenuOpen] = useState(false);

    if (!task) return null;

    const dateConfig = getDueDateConfig(task.dueDate, t, getDateFnsLocale(i18n.language), i18n.language.startsWith("cs"));
    const isRight = controlsSide === "right";
    const isRowBusy = toggleMutation.isPending || deleteMutation.isPending;
    const canTapBody = tapItemToAct && !task.completed && !isRowBusy;

    const handleBodyKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (!canTapBody) return;
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setMenuOpen(true);
        }
    };

    const checkboxSlot = (
        <div className="flex items-center shrink-0 self-start h-6">
            <Checkbox
                checked={task.completed}
                aria-label={t("tasks.markCompletedAria", { title: task.title })}
                onCheckedChange={() => toggleMutation.mutate(task.id)}
                disabled={isRowBusy}
                className="size-4.5 rounded-[5px]"
            />
        </div>
    );

    const actionsMenu = !task.completed ? (
        <TaskActionsMenu
            task={task}
            workspaceId={workspaceId}
            onEdit={() => onEdit(task)}
            onDelete={() => deleteMutation.mutate(task.id)}
            open={menuOpen}
            onOpenChange={setMenuOpen}
            align={isRight ? "start" : "end"}
            disabled={isRowBusy}
        />
    ) : null;

    return (
        <div
            className={cn(
                "group relative flex items-start gap-2.5 sm:gap-3 w-full min-w-0 rounded-xl border transition-colors duration-200 p-2.5 bg-card/60 border-border/40",
                task.completed && "bg-muted/10 border-border/30"
            )}
        >
            {!task.completed && dateConfig?.strip && (
                <div className={cn("absolute left-0 top-3 bottom-3 w-1 rounded-r-full", dateConfig.strip)} />
            )}

            {isRight ? (
                actionsMenu && (
                    <div className="flex items-center shrink-0 self-start h-6">
                        {actionsMenu}
                    </div>
                )
            ) : (
                checkboxSlot
            )}

            <div
                className={cn(
                    "flex-1 min-w-0",
                    canTapBody && "cursor-pointer select-none rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                )}
                role={canTapBody ? "button" : undefined}
                tabIndex={canTapBody ? 0 : undefined}
                aria-label={canTapBody ? t("tasks.optionsAria", { title: task.title }) : undefined}
                onClick={canTapBody ? () => setMenuOpen(true) : undefined}
                onKeyDown={canTapBody ? handleBodyKeyDown : undefined}
            >
                <span
                    className={cn(
                        "font-medium leading-6 transition-colors block min-w-0 truncate text-sm",
                        task.completed ? "line-through text-muted-foreground" : "text-foreground"
                    )}
                    title={task.title}
                >
                    {task.title}
                </span>
                {task.description && (
                    <p
                        className="text-muted-foreground leading-snug min-w-0 truncate mt-0.5 text-xs"
                        title={task.description}
                    >
                        {task.description}
                    </p>
                )}
                {(dateConfig || workspaceBadge) && (
                    <div className="flex items-center gap-2 mt-1 min-w-0">
                        {dateConfig && (
                            <span
                                className={cn(
                                    "text-[0.625rem] font-medium px-1.5 py-0.2 rounded border bg-muted/30 shrink-0",
                                    dateConfig.cls
                                )}
                            >
                                {dateConfig.text}
                            </span>
                        )}
                        {workspaceBadge}
                    </div>
                )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 self-start h-6">
                {task.assignee && (
                    <TaskAssigneeAvatar name={task.assignee.name} sizeClass="size-5" textClass="text-[0.5rem]" />
                )}

                {isRight ? checkboxSlot : actionsMenu}
            </div>
        </div>
    );
}

export default TaskItem;
