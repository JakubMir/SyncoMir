import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCheck, ChevronRight, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

import { useGroupTasks, useWorkspaceGroup } from "@/hooks/use-groups.ts";
import { taskKeys } from "@/hooks/use-tasks.ts";
import { workspaceKeys } from "@/hooks/use-workspaces.ts";
import { taskService } from "@/services/taskService.ts";
import { taskSchema, type TaskValues } from "@/lib/validations/task-schema.ts";
import { Button } from "@/components/ui/button.tsx";
import InputField from "@/components/auth/input-field.tsx";
import TaskItem from "@/components/task/task-item.tsx";
import AssigneePicker from "@/components/task/assignee-picker.tsx";
import DatePicker from "@/components/task/date-picker.tsx";
import { GroupWorkspaceFilterBar } from "@/components/group/group-workspace-filter-bar.tsx";
import { WorkspaceBadge } from "@/components/group/workspace-badge.tsx";
import { WorkspaceTargetSelector } from "@/components/group/workspace-target-selector.tsx";
import { DegradedGroupState } from "@/components/group/degraded-group-state.tsx";
import { GroupPartialErrorBanner } from "@/components/group/group-partial-error-banner.tsx";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";
import { PageHeader } from "@/components/layout/page-header.tsx";
import { getPageTitle } from "@/config/routes.ts";
import { cn, isValidUuid, withUndo } from "@/lib/utils.ts";
import type { TaskResponse } from "@/types";

export default function GroupTasksPage() {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const { groupId } = useParams<{ groupId: string }>();
    const safeGroupId = groupId ?? "";
    const isValidId = isValidUuid(safeGroupId);

    const { data: group, isLoading: isGroupLoading, isError: isGroupError } = useWorkspaceGroup(safeGroupId);
    const workspaces = group?.workspaces ?? [];

    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
    const [targetWorkspaceId, setTargetWorkspaceId] = useState<string>("");
    const [isCreating, setIsCreating] = useState(false);
    const [showCompleted, setShowCompleted] = useState(false);
    const [isBulkPending, setIsBulkPending] = useState(false);

    const effectiveFilterId =
        selectedWorkspaceId && workspaces.some((w) => w.id === selectedWorkspaceId)
            ? selectedWorkspaceId
            : null;
    const activeWorkspaces = effectiveFilterId
        ? workspaces.filter((w) => w.id === effectiveFilterId)
        : workspaces;
    const resolvedTargetWsId =
        (targetWorkspaceId && workspaces.some((w) => w.id === targetWorkspaceId)
            ? targetWorkspaceId
            : null) ??
        effectiveFilterId ??
        workspaces[0]?.id ??
        "";

    const {
        tasks,
        isLoading: isTasksLoading,
        isError: isTasksError,
        hasPartialError,
        refetchFailed,
    } = useGroupTasks(activeWorkspaces);

    const {
        register,
        control,
        handleSubmit,
        reset,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<TaskValues>({
        resolver: zodResolver(taskSchema),
        defaultValues: { title: "", description: "", completed: false, dueDate: null, assigneeId: null },
    });

    // Guard against silent target-workspace fallback (e.g. SSE removal or group switch) leaking a foreign assigneeId
    const [prevTargetWsId, setPrevTargetWsId] = useState(resolvedTargetWsId);
    if (prevTargetWsId !== resolvedTargetWsId) {
        setPrevTargetWsId(resolvedTargetWsId);
        setValue("assigneeId", null);
    }

    const selectedDate = useWatch({ control, name: "dueDate" });
    const selectedAssigneeId = useWatch({ control, name: "assigneeId" });

    if (isGroupLoading || isTasksLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
        );
    }

    if (!isValidId || isGroupError || !group || isTasksError) {
        return <WorkspaceErrorState />;
    }

    const activeEntries = tasks.filter((e) => !e.item.completed);
    const completedEntries = tasks.filter((e) => e.item.completed);
    const showBadges = effectiveFilterId === null && workspaces.length > 1;

    const handleTargetWorkspaceChange = (nextWsId: string) => {
        if (nextWsId !== resolvedTargetWsId) {
            setTargetWorkspaceId(nextWsId);
            // Clear assignee so a member from a different workspace can never be submitted
            setValue("assigneeId", null);
        }
    };

    const handleSelectFilter = (wsId: string | null) => {
        setSelectedWorkspaceId(wsId);
        if (wsId) {
            handleTargetWorkspaceChange(wsId);
        }
    };

    const collapseForm = () => {
        reset();
        setIsCreating(false);
    };

    const onSubmit = async (values: TaskValues) => {
        if (!resolvedTargetWsId) return;
        const payload = { ...values, description: values.description?.trim() || null };
        try {
            await taskService.createTask(resolvedTargetWsId, payload);
            queryClient.invalidateQueries({ queryKey: taskKeys.list(resolvedTargetWsId) });
            queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(resolvedTargetWsId) });
            collapseForm();
        } catch {
            toast.error(t("tasks.failedCreate"));
        }
    };

    const handleCompleteAll = async () => {
        const wsIds = [...new Set(activeEntries.map((e) => e.workspace.id))];
        if (wsIds.length === 0) return;
        try {
            setIsBulkPending(true);
            const results = await Promise.allSettled(
                wsIds.map((wsId) => taskService.completeAll(wsId, true))
            );
            let anyFailed = false;
            results.forEach((result, idx) => {
                const wsId = wsIds[idx];
                if (result.status === "fulfilled") {
                    queryClient.invalidateQueries({ queryKey: taskKeys.list(wsId) });
                    queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(wsId) });
                } else {
                    anyFailed = true;
                }
            });
            if (anyFailed) {
                toast.error(t("tasks.failedUpdate"));
            }
        } finally {
            setIsBulkPending(false);
        }
    };

    const clearCompleted = async () => {
        const byWs = new Map<string, string[]>();
        for (const entry of completedEntries) {
            const list = byWs.get(entry.workspace.id);
            if (list) list.push(entry.item.id);
            else byWs.set(entry.workspace.id, [entry.item.id]);
        }
        if (byWs.size === 0) return;

        const entries = Array.from(byWs.entries());
        const snapshots = new Map<string, TaskResponse[] | undefined>();

        await Promise.all(
            entries.map(([wsId]) => queryClient.cancelQueries({ queryKey: taskKeys.list(wsId) }))
        );
        entries.forEach(([wsId, ids]) => {
            const prev = queryClient.getQueryData<TaskResponse[]>(taskKeys.list(wsId));
            snapshots.set(wsId, prev);
            if (prev) {
                const deletedSet = new Set(ids);
                queryClient.setQueryData<TaskResponse[]>(
                    taskKeys.list(wsId),
                    prev.filter((item) => !deletedSet.has(item.id))
                );
            }
        });

        try {
            setIsBulkPending(true);
            await withUndo(
                async () => {
                    const results = await Promise.allSettled(
                        entries.map(([wsId, ids]) => taskService.deleteTasksBulk(wsId, ids))
                    );
                    let anyFailed = false;
                    results.forEach((result, idx) => {
                        const [wsId] = entries[idx];
                        if (result.status === "fulfilled") {
                            queryClient.invalidateQueries({ queryKey: taskKeys.list(wsId) });
                            queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(wsId) });
                        } else {
                            anyFailed = true;
                            const prev = snapshots.get(wsId);
                            if (prev) {
                                queryClient.setQueryData(taskKeys.list(wsId), prev);
                            }
                        }
                    });
                    if (anyFailed) {
                        toast.error(t("tasks.failedClear"));
                    }
                },
                () => t("tasks.clearedToast")
            )(undefined);
        } catch (err) {
            entries.forEach(([wsId]) => {
                const prev = snapshots.get(wsId);
                if (prev) {
                    queryClient.setQueryData(taskKeys.list(wsId), prev);
                }
            });
            if (!(err instanceof Error) || err.message !== "UNDO_ACTION") {
                toast.error(t("tasks.failedClear"));
            }
        } finally {
            setIsBulkPending(false);
        }
    };

    const headerAction =
        activeEntries.length > 0 ? (
            <Button
                variant="outline"
                size="sm"
                onClick={() => void handleCompleteAll()}
                disabled={isBulkPending}
                className="text-xs gap-1.5 h-8 border-border/60 text-muted-foreground hover:text-foreground cursor-pointer"
            >
                <CheckCheck className="size-4 text-primary" />
                {t("tasks.checkAll")}
            </Button>
        ) : undefined;

    return (
        <div className="max-w-3xl mx-auto space-y-4 w-full">
            <PageHeader
                title={getPageTitle()}
                description={t("tasks.openCount", {
                    open: activeEntries.length,
                    completed: completedEntries.length,
                })}
                action={headerAction}
            />

            <DegradedGroupState group={group} />

            <GroupPartialErrorBanner
                hasPartialError={hasPartialError}
                onRetry={refetchFailed}
            />

            {workspaces.length > 0 && (
                <>
                    <GroupWorkspaceFilterBar
                        workspaces={workspaces}
                        selectedWorkspaceId={effectiveFilterId}
                        onSelect={handleSelectFilter}
                    />

                    <div className="bg-card border rounded-xl shadow-sm overflow-hidden transition-colors duration-200">
                        {!isCreating ? (
                            <Button
                                type="button"
                                onClick={() => setIsCreating(true)}
                                className="w-full bg-transparent flex items-center justify-start gap-2 px-4 py-3.5 text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors cursor-pointer"
                            >
                                <Plus className="w-4 h-4" /> {t("tasks.addTaskPrompt")}
                            </Button>
                        ) : (
                            <form
                                onSubmit={handleSubmit(onSubmit)}
                                className="p-4 flex flex-col gap-4 bg-muted/10"
                            >
                                <div className="space-y-3">
                                    <InputField
                                        id="group-task-title"
                                        type="text"
                                        label=""
                                        placeholder={t("tasks.titlePlaceholder")}
                                        registration={register("title")}
                                        error={errors.title}
                                        minLength={1}
                                        maxLength={50}
                                        autoFocus
                                        className="font-medium border-none shadow-none bg-transparent! focus-visible:ring-0 px-0 text-base h-auto"
                                    />
                                    <InputField
                                        id="group-task-desc"
                                        type="text"
                                        label=""
                                        placeholder={t("tasks.descriptionPlaceholder")}
                                        registration={register("description")}
                                        error={errors.description}
                                        maxLength={100}
                                        className="text-sm text-muted-foreground border-none shadow-none bg-transparent! focus-visible:ring-0 px-0 h-auto"
                                    />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/40">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <WorkspaceTargetSelector
                                            workspaces={workspaces}
                                            value={resolvedTargetWsId}
                                            onChange={handleTargetWorkspaceChange}
                                        />
                                        <DatePicker
                                            value={selectedDate ?? null}
                                            onChange={(val) => setValue("dueDate", val)}
                                        />
                                        <AssigneePicker
                                            workspaceId={resolvedTargetWsId}
                                            value={selectedAssigneeId ?? null}
                                            onChange={(val) => setValue("assigneeId", val)}
                                        />
                                    </div>

                                    <div className="flex items-center gap-2 ml-auto">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={collapseForm}
                                        >
                                            {t("common.cancel")}
                                        </Button>
                                        <Button
                                            type="submit"
                                            size="sm"
                                            disabled={isSubmitting}
                                            className="primary-btn-text"
                                        >
                                            {isSubmitting ? t("common.adding") : t("tasks.addTaskButton")}
                                        </Button>
                                    </div>
                                </div>
                            </form>
                        )}
                    </div>

                    <div className="space-y-2">
                        {activeEntries.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground text-sm border border-dashed rounded-xl">
                                {t("tasks.emptyState")}
                            </div>
                        ) : (
                            activeEntries.map((entry) => (
                                <TaskItem
                                    key={entry.item.id}
                                    task={entry.item}
                                    workspaceId={entry.workspace.id}
                                    workspaceBadge={
                                        showBadges ? <WorkspaceBadge workspace={entry.workspace} /> : undefined
                                    }
                                />
                            ))
                        )}
                    </div>

                    {completedEntries.length > 0 && (
                        <div className="pt-4">
                            <div className="flex items-center justify-between mb-3">
                                <button
                                    type="button"
                                    onClick={() => setShowCompleted(!showCompleted)}
                                    className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                >
                                    <ChevronRight
                                        className={cn(
                                            "w-4 h-4 transition-transform duration-200",
                                            showCompleted && "rotate-90"
                                        )}
                                    />
                                    {t("tasks.completed")} ({completedEntries.length})
                                </button>
                                {showCompleted && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => void clearCompleted()}
                                        disabled={isBulkPending}
                                        className="text-xs text-muted-foreground hover:text-destructive h-7 cursor-pointer"
                                    >
                                        {t("common.clearAll")}
                                    </Button>
                                )}
                            </div>

                            {showCompleted && (
                                <div className="space-y-2 opacity-75">
                                    {completedEntries.map((entry) => (
                                        <TaskItem
                                            key={entry.item.id}
                                            task={entry.item}
                                            workspaceId={entry.workspace.id}
                                            workspaceBadge={
                                                showBadges ? (
                                                    <WorkspaceBadge workspace={entry.workspace} />
                                                ) : undefined
                                            }
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
