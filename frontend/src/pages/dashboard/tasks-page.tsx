import {useState} from "react";
import {useParams} from "react-router-dom";
import {useForm, useWatch} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {CheckCheck, ChevronRight, Loader2, Plus} from "lucide-react";

import {useCompleteAllTasks, useCreateTask, useDeleteBulkTasks, useTasks} from "@/hooks/use-tasks";
import {taskSchema, type TaskValues} from "@/lib/validations/task-schema.ts";
import {Button} from "@/components/ui/button";
import InputField from "@/components/auth/input-field";
import TaskItem from "@/components/task/task-item";
import {cn, isValidUuid} from "@/lib/utils";
import AssigneePicker from "@/components/task/assignee-picker.tsx";
import DatePicker from "@/components/task/date-picker.tsx";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";
import {getPageTitle} from "@/config/routes.ts";
import {PageHeader} from "@/components/layout/page-header.tsx";
import {toast} from "sonner";
import {useTranslation} from "react-i18next";

export default function TasksPage() {
    const {t} = useTranslation();
    const {workspaceId} = useParams<{ workspaceId: string }>();
    const safeWorkspaceId = workspaceId ?? "";
    const isValidId = isValidUuid(safeWorkspaceId);

    const {data: tasksResponse, isLoading: isTasksLoading, isError} = useTasks(safeWorkspaceId);
    const createMutation = useCreateTask(safeWorkspaceId);
    const deleteBulkMutation = useDeleteBulkTasks(safeWorkspaceId);
    const completeAllMutation = useCompleteAllTasks(safeWorkspaceId);

    const [isCreating, setIsCreating] = useState(false);
    const [showCompleted, setShowCompleted] = useState(false);

    const {register, control, handleSubmit, reset, setValue, formState: {errors, isSubmitting}} = useForm<TaskValues>({
        resolver: zodResolver(taskSchema),
        defaultValues: {title: "", description: "", completed: false, dueDate: null, assigneeId: null},
    });

    const selectedDate = useWatch({control, name: "dueDate"});
    const selectedAssigneeId = useWatch({control, name: "assigneeId"});

    const tasks = tasksResponse ?? [];

    if (isTasksLoading) {
        return (<div className="flex justify-center items-center min-h-[60vh]">
            <Loader2 className="w-6 h-6 animate-spin text-primary"/>
        </div>);
    }

    if (!isValidId || isError) {
        return <WorkspaceErrorState />;
    }

    const collapseForm = () => {
        reset();
        setIsCreating(false);
    };

    const onSubmit = async (values: TaskValues) => {
        const payload = {
            ...values, description: values.description?.trim() || null
        };
        try {
            await createMutation.mutateAsync(payload);
            collapseForm();
        } catch {
            toast.error(t("tasks.failedCreate"));
        }
    };

    const clearCompleted = () => {
        const taskIds = completedTasks.map((t) => t.id);

        if (taskIds.length === 0) return;

        // Use mutate() so clicking Undo does not emit an unhandled promise rejection
        deleteBulkMutation.mutate(taskIds);
    };

    const activeTasks = tasks.filter((t) => !t.completed);
    const completedTasks = tasks.filter((t) => t.completed);
    const isPending = isSubmitting || createMutation.isPending;

    const headerAction = activeTasks.length > 0 ? (
        <Button
            variant="outline"
            size="sm"
            onClick={() => completeAllMutation.mutate(true)}
            disabled={completeAllMutation.isPending}
            className="text-xs gap-1.5 h-8 border-border/60 text-muted-foreground hover:text-foreground cursor-pointer"
        >
            <CheckCheck className="size-4 text-primary" />
            {t("tasks.checkAll")}
        </Button>
    ) : undefined;

    return (<div className="max-w-3xl mx-auto space-y-4 w-full">
        <PageHeader
            title={getPageTitle()}
            description={t("tasks.openCount", {open: activeTasks.length, completed: completedTasks.length})}
            action={headerAction}
        />

        <div className="bg-card border rounded-xl shadow-sm overflow-hidden transition-colors duration-200">
            {!isCreating ? (<Button
                type="button"
                onClick={() => setIsCreating(true)}
                className="w-full bg-transparent flex items-center justify-start gap-2 px-4 py-3.5 text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
            >
                <Plus className="w-4 h-4"/> {t("tasks.addTaskPrompt")}
            </Button>) : (<form onSubmit={handleSubmit(onSubmit)} className="p-4 flex flex-col gap-4 bg-muted/10">
                <div className="space-y-3">
                    <InputField
                        id="title"
                        type="text"
                        label=""
                        placeholder={t("tasks.titlePlaceholder")}
                        registration={register("title")}
                        error={errors.title}
                        minLength={1}
                        maxLength={50}
                        autoFocus
                        className="bg-background"
                    />
                    <InputField
                        label=""
                        registration={register("description")}
                        placeholder={t("tasks.descriptionPlaceholder")}
                        error={errors.description}
                        maxLength={100}
                    />
                </div>

                <div
                    className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-4 border-t border-border/50">
                    <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto shrink-0">
                        <AssigneePicker
                            workspaceId={safeWorkspaceId}
                            value={selectedAssigneeId || null}
                            onChange={(id) => setValue("assigneeId", id)}
                        />
                        <DatePicker
                            value={selectedDate || null}
                            onChange={(date) => setValue("dueDate", date)}
                        />
                    </div>

                    <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto shrink-0">
                        <Button type="button" variant="ghost" size="sm" onClick={collapseForm}
                                className="h-8 text-xs mobile-outline">{t("common.cancel")}</Button>
                        <Button type="submit" disabled={isPending} size="sm"
                                className="h-8 px-4 text-xs primary-btn-text">
                            {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin mr-2"/>}
                            {t("tasks.addTaskButton")}
                        </Button>
                    </div>
                </div>
            </form>)}
        </div>

        {/* Active Tasks List */}
        {activeTasks.length > 0 && (<div className="space-y-2">
            {activeTasks.map((task) => (<TaskItem key={task.id} task={task} workspaceId={safeWorkspaceId}/>))}
        </div>)}

        {/* Completed Tasks */}
        {completedTasks.length > 0 && (<div className="pt-6">
            <div className="h-7 flex items-center justify-between mb-3 px-1">
                <button type="button" onClick={() => setShowCompleted(!showCompleted)}
                        className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                    <ChevronRight
                        className={cn("w-4 h-4 transition-transform duration-200", showCompleted && "rotate-90")}/>
                    {t("tasks.completed")} <span
                    className="bg-muted px-2 py-0.5 rounded-full text-xs tabular-nums">{completedTasks.length}</span>
                </button>
                {showCompleted && (<Button
                    variant="ghost"
                    size="sm"
                    onClick={clearCompleted}
                    disabled={deleteBulkMutation.isPending}
                    className="text-xs text-muted-foreground hover:text-destructive h-7"
                >
                    {deleteBulkMutation.isPending ? (<Loader2 className="w-3.5 h-3.5 animate-spin"/>) : t("common.clearAll")}
                </Button>)}
            </div>
            {showCompleted && (<div className="space-y-2 opacity-70">
                {completedTasks.map((task) => (
                    <TaskItem key={task.id} task={task} workspaceId={safeWorkspaceId}/>))}
            </div>)}
        </div>)}
    </div>);
}