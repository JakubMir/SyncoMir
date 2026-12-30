import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
    addDays,
    addWeeks,
    format,
    isAfter,
    isBefore,
    isToday,
    parseISO,
    startOfToday,
    startOfWeek,
    subDays,
    subWeeks,
} from "date-fns";
import { ChevronLeft, ChevronRight, Loader2, Plus } from "lucide-react";
import {
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    PointerSensor,
    useDroppable,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button.tsx";
import DraggableMealChip from "@/components/meal/draggable-meal-chip.tsx";
import MealPlanDialog from "@/components/meal/meal-plan-dialog.tsx";
import { GroupWorkspaceFilterBar } from "@/components/group/group-workspace-filter-bar.tsx";
import { WorkspaceBadge } from "@/components/group/workspace-badge.tsx";
import { WorkspaceTargetSelector } from "@/components/group/workspace-target-selector.tsx";
import { DegradedGroupState } from "@/components/group/degraded-group-state.tsx";
import { GroupPartialErrorBanner } from "@/components/group/group-partial-error-banner.tsx";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";
import { PageHeader } from "@/components/layout/page-header.tsx";
import { getPageTitle } from "@/config/routes.ts";
import { useGroupMeals, useWorkspaceGroup } from "@/hooks/use-groups.ts";
import { mealKeys } from "@/hooks/use-meals.ts";
import { workspaceKeys } from "@/hooks/use-workspaces.ts";
import { mealService } from "@/services/mealService.ts";
import type { MealPlanFormValues } from "@/lib/validations/meal-plan-schema.ts";
import type { AggregatedItem, MealPlan, MealPlanResponse } from "@/types";
import { cn, isValidUuid, withUndo } from "@/lib/utils.ts";
import { getDateFnsLocale } from "@/i18n";
import { useHorizontalSwipe } from "@/hooks/use-horizontal-swipe.ts";

interface GroupDroppableDayRowProps {
    day: Date;
    isCurrentDay: boolean;
    dailyEntries: AggregatedItem<MealPlan>[];
    showBadges: boolean;
    onAddClick: () => void;
    onEditMeal: (entry: AggregatedItem<MealPlan>) => void;
    onDeleteMeal: (entry: AggregatedItem<MealPlan>) => void;
}

function GroupDroppableDayRow({
    day,
    isCurrentDay,
    dailyEntries,
    showBadges,
    onAddClick,
    onEditMeal,
    onDeleteMeal,
}: GroupDroppableDayRowProps) {
    const { t, i18n } = useTranslation();
    const locale = getDateFnsLocale(i18n.language);
    const isCzech = i18n.language.startsWith("cs");
    const dayName = format(day, "EEEE", { locale });
    const dateStr = format(day, "yyyy-MM-dd");
    const isPastDay = isBefore(day, startOfToday());

    const { isOver, setNodeRef } = useDroppable({
        id: dateStr,
        data: { date: dateStr },
    });

    return (
        <li
            ref={setNodeRef}
            className={cn(
                "group flex flex-col md:grid md:grid-cols-[110px_1fr] transition-colors duration-200",
                isCurrentDay && !isOver ? "bg-primary/5" : "hover:bg-muted/10",
                isOver && "bg-primary/10 ring-2 ring-primary ring-inset"
            )}
            aria-current={isCurrentDay ? "date" : undefined}
        >
            <div
                className={cn(
                    "p-3 md:p-4 flex md:flex-col items-center md:items-start gap-2 border-b md:border-b-0 md:border-r border-border/30",
                    isCurrentDay ? "bg-primary/10" : "bg-muted/20"
                )}
            >
                <span
                    className={cn(
                        "text-sm md:text-xl font-bold tracking-tight",
                        isCurrentDay ? "text-primary" : "text-foreground"
                    )}
                >
                    {format(day, isCzech ? "d." : "d", { locale })}
                </span>
                <span
                    className={cn(
                        "text-xs font-semibold uppercase tracking-wider",
                        isCurrentDay ? "text-primary" : "text-muted-foreground"
                    )}
                >
                    {dayName}
                </span>
            </div>

            <div className="p-3 md:p-4 flex flex-wrap items-center gap-2 min-h-16 content-start">
                {dailyEntries.map((entry) => (
                    <DraggableMealChip
                        key={entry.item.id}
                        workspaceId={entry.workspace.id}
                        meal={entry.item}
                        onEdit={() => onEditMeal(entry)}
                        onDelete={() => onDeleteMeal(entry)}
                        workspaceBadge={
                            showBadges ? (
                                <WorkspaceBadge workspace={entry.workspace} className="py-0 text-[0.625rem]" />
                            ) : undefined
                        }
                    />
                ))}

                {!isPastDay && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onAddClick}
                        aria-label={t("meals.addMealForDayAria", { day: dayName })}
                        aria-haspopup="dialog"
                        className="h-8 rounded-full text-muted-foreground opacity-70 group-hover:opacity-100 hover:text-foreground hover:bg-muted cursor-pointer"
                    >
                        <Plus className="w-4 h-4 mr-1.5" />
                        <span className="text-xs font-medium">{t("common.add")}</span>
                    </Button>
                )}
            </div>
        </li>
    );
}

export default function GroupMealsPage() {
    const { t, i18n } = useTranslation();
    const queryClient = useQueryClient();
    const locale = getDateFnsLocale(i18n.language);
    const isCzech = i18n.language.startsWith("cs");
    const { groupId } = useParams<{ groupId: string }>();
    const safeGroupId = groupId ?? "";
    const isValidId = isValidUuid(safeGroupId);

    const { data: group, isLoading: isGroupLoading, isError: isGroupError } = useWorkspaceGroup(safeGroupId);
    const workspaces = group?.workspaces ?? [];

    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
    const [targetWorkspaceId, setTargetWorkspaceId] = useState<string>("");
    const [currentDate, setCurrentDate] = useState(() => new Date());
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDraggingMeal, setIsDraggingMeal] = useState(false);
    const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
    const [editingEntry, setEditingEntry] = useState<AggregatedItem<MealPlan> | null>(null);
    const [selectedDateForDialog, setSelectedDateForDialog] = useState<Date | undefined>(undefined);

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

    const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
    const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));
    const fromStr = format(weekStart, "yyyy-MM-dd");
    const toStr = format(addDays(weekStart, 6), "yyyy-MM-dd");

    const {
        meals,
        isLoading: isMealsLoading,
        isError: isMealsError,
        hasPartialError,
        refetchFailed,
    } = useGroupMeals(activeWorkspaces, fromStr, toStr);

    const mealsByDate = useMemo(() => {
        const map = new Map<string, AggregatedItem<MealPlan>[]>();
        for (const entry of meals) {
            const list = map.get(entry.item.date);
            if (list) list.push(entry);
            else map.set(entry.item.date, [entry]);
        }
        return map;
    }, [meals]);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(KeyboardSensor)
    );

    const today = startOfToday();
    const isPrevDisabled = isBefore(weekStart, subDays(today, 60));
    const isNextDisabled = isAfter(addDays(weekStart, 6), addDays(today, 90));

    const swipeHandlers = useHorizontalSwipe({
        enabled: !isDraggingMeal && !isDialogOpen,
        onSwipeLeft: () => {
            if (!isNextDisabled) setCurrentDate((prev) => addWeeks(prev, 1));
        },
        onSwipeRight: () => {
            if (!isPrevDisabled) setCurrentDate((prev) => subWeeks(prev, 1));
        },
    });

    if (isGroupLoading || isMealsLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
        );
    }

    if (!isValidId || isGroupError || !group || isMealsError) {
        return <WorkspaceErrorState />;
    }

    const showBadges = effectiveFilterId === null && workspaces.length > 1;

    const invalidateMealCaches = (wsId: string) => {
        queryClient.invalidateQueries({ queryKey: mealKeys.list(wsId) });
        queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(wsId) });
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        setIsDraggingMeal(false);
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const draggedMealId = active.id as string;
        const targetDateStr = over.id as string;
        const entry = meals.find((m) => m.item.id === draggedMealId);
        if (!entry || entry.item.date === targetDateStr) return;

        try {
            await mealService.updateMealPlan(entry.workspace.id, draggedMealId, {
                dates: [parseISO(targetDateStr)],
                recipeId: entry.item.recipe?.id ?? null,
                customName: entry.item.customName ?? null,
            });
            invalidateMealCaches(entry.workspace.id);
        } catch {
            toast.error(t("meals.failedMove"));
        }
    };

    const openCreateDialog = (day: Date) => {
        setDialogMode("create");
        setEditingEntry(null);
        setSelectedDateForDialog(day);
        setTargetWorkspaceId(effectiveFilterId ?? workspaces[0]?.id ?? "");
        setIsDialogOpen(true);
    };

    const openEditDialog = (entry: AggregatedItem<MealPlan>) => {
        setDialogMode("edit");
        setEditingEntry(entry);
        setSelectedDateForDialog(parseISO(entry.item.date));
        setIsDialogOpen(true);
    };

    const handleDeleteMeal = async (entry: AggregatedItem<MealPlan>) => {
        const wsId = entry.workspace.id;
        await queryClient.cancelQueries({ queryKey: mealKeys.list(wsId) });
        const queries = queryClient.getQueriesData<MealPlanResponse[]>({
            queryKey: mealKeys.list(wsId),
        });
        const snapshots = queries.map(([key, data]) => ({ key, data }));

        queries.forEach(([key, oldData]) => {
            if (oldData) {
                queryClient.setQueryData(
                    key,
                    oldData.filter((m) => m.id !== entry.item.id)
                );
            }
        });

        try {
            await withUndo(
                () => mealService.deleteMealPlan(wsId, entry.item.id),
                () => t("meals.removedToast")
            )(undefined);
            invalidateMealCaches(wsId);
        } catch (err) {
            snapshots.forEach(({ key, data }) => {
                queryClient.setQueryData(key, data);
            });
            if (!(err instanceof Error) || err.message !== "UNDO_ACTION") {
                toast.error(t("meals.failedRemove"));
            }
        }
    };

    const handleDialogSubmit = async (values: MealPlanFormValues) => {
        if (dialogMode === "create") {
            if (!resolvedTargetWsId) return;
            await mealService.createMealPlans(resolvedTargetWsId, values);
            invalidateMealCaches(resolvedTargetWsId);
        } else if (editingEntry) {
            await mealService.updateMealPlan(editingEntry.workspace.id, editingEntry.item.id, values);
            invalidateMealCaches(editingEntry.workspace.id);
        }
    };

    const weekRangeLabel = isCzech
        ? `${format(weekStart, "d. MMM", { locale })} – ${format(addDays(weekStart, 6), "d. MMM yyyy", { locale })}`
        : `${format(weekStart, "MMM d", { locale })} – ${format(addDays(weekStart, 6), "MMM d, yyyy", { locale })}`;

    const headerAction = (
        <div className="flex items-center gap-1.5 bg-card border rounded-lg p-1 shadow-xs">
            <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 cursor-pointer"
                onClick={() => setCurrentDate((prev) => subWeeks(prev, 1))}
                disabled={isPrevDisabled}
                aria-label={t("meals.previousWeek")}
            >
                <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs font-medium px-2.5 cursor-pointer"
                onClick={() => setCurrentDate(new Date())}
            >
                {t("common.today")}
            </Button>
            <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 cursor-pointer"
                onClick={() => setCurrentDate((prev) => addWeeks(prev, 1))}
                disabled={isNextDisabled}
                aria-label={t("meals.nextWeek")}
            >
                <ChevronRight className="h-4 w-4" />
            </Button>
        </div>
    );

    return (
        <div className="flex flex-1 flex-col max-w-4xl mx-auto space-y-4 w-full pb-10">
            <PageHeader
                title={getPageTitle()}
                description={weekRangeLabel}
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
                        onSelect={setSelectedWorkspaceId}
                    />

                    <DndContext
                        sensors={sensors}
                        onDragStart={() => setIsDraggingMeal(true)}
                        onDragEnd={(e) => void handleDragEnd(e)}
                        onDragCancel={() => setIsDraggingMeal(false)}
                    >
                        <div {...swipeHandlers} className="flex-1">
                            <ul className="bg-card border rounded-2xl shadow-sm overflow-hidden divide-y divide-border/40">
                                {weekDays.map((day) => {
                                    const dateKey = format(day, "yyyy-MM-dd");
                                    return (
                                        <GroupDroppableDayRow
                                            key={dateKey}
                                            day={day}
                                            isCurrentDay={isToday(day)}
                                            dailyEntries={mealsByDate.get(dateKey) ?? []}
                                            showBadges={showBadges}
                                            onAddClick={() => openCreateDialog(day)}
                                            onEditMeal={openEditDialog}
                                            onDeleteMeal={(entry) => void handleDeleteMeal(entry)}
                                        />
                                    );
                                })}
                            </ul>
                        </div>
                    </DndContext>

                    <MealPlanDialog
                        key={`${dialogMode}-${editingEntry?.item.id ?? selectedDateForDialog?.toISOString() ?? "new"}`}
                        mode={dialogMode}
                        open={isDialogOpen}
                        onOpenChange={setIsDialogOpen}
                        initialDate={selectedDateForDialog}
                        initialValues={
                            editingEntry
                                ? {
                                      dates: [parseISO(editingEntry.item.date)],
                                      recipeId: editingEntry.item.recipe?.id ?? null,
                                      customName: editingEntry.item.customName ?? "",
                                  }
                                : undefined
                        }
                        headerSlot={
                            dialogMode === "create" && workspaces.length > 1 ? (
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground">
                                        {t("groups.targetWorkspaceLabel")}
                                    </span>
                                    <WorkspaceTargetSelector
                                        workspaces={workspaces}
                                        value={resolvedTargetWsId}
                                        onChange={setTargetWorkspaceId}
                                    />
                                </div>
                            ) : undefined
                        }
                        onSubmit={handleDialogSubmit}
                    />
                </>
            )}
        </div>
    );
}
