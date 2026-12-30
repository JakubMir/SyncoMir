import {useMemo, useState} from "react";
import {useParams} from "react-router-dom";
import {
    addDays, addWeeks, format, isAfter, isBefore, isToday, parseISO, startOfToday, startOfWeek, subDays, subWeeks
} from "date-fns";
import {ChevronLeft, ChevronRight, Loader2} from "lucide-react";
import {Button} from "@/components/ui/button";
import {DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors} from "@dnd-kit/core";

import DroppableDayRow from "@/components/meal/droppable-day-row";
import MealPlanDialog from "@/components/meal/meal-plan-dialog";
import {useCreateMealPlans, useDeleteMealPlan, useMealPlans, useUpdateMealPlan} from "@/hooks/use-meals";
import type {MealPlanFormValues} from "@/lib/validations/meal-plan-schema";
import type {MealPlan} from "@/types";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";
import {isValidUuid} from "@/lib/utils.ts";
import {getPageTitle} from "@/config/routes.ts";
import {PageHeader} from "@/components/layout/page-header.tsx";
import {useTranslation} from "react-i18next";
import {getDateFnsLocale} from "@/i18n";
import {useHorizontalSwipe} from "@/hooks/use-horizontal-swipe";

export default function MealsPage() {
    const {t, i18n} = useTranslation();
    const locale = getDateFnsLocale(i18n.language);
    const isCzech = i18n.language.startsWith("cs");
    const {workspaceId} = useParams<{ workspaceId: string }>();
    const safeWorkspaceId = workspaceId ?? "";
    const isValidId = isValidUuid(safeWorkspaceId);

    const [currentDate, setCurrentDate] = useState(() => new Date());
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDraggingMeal, setIsDraggingMeal] = useState(false);
    const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
    const [editingMeal, setEditingMeal] = useState<MealPlan | null>(null);
    const [selectedDateForDialog, setSelectedDateForDialog] = useState<Date | undefined>(undefined);

    const weekStart = startOfWeek(currentDate, {weekStartsOn: 1});
    const weekDays = Array.from({length: 7}).map((_, i) => addDays(weekStart, i));

    const fromStr = format(weekStart, "yyyy-MM-dd");
    const toStr = format(addDays(weekStart, 6), "yyyy-MM-dd");

    const {data: rawMeals = [], isLoading, isError} = useMealPlans(safeWorkspaceId, fromStr, toStr);
    const createMutation = useCreateMealPlans(safeWorkspaceId);
    const updateMealPlanMutation = useUpdateMealPlan(safeWorkspaceId);
    const deleteMutation = useDeleteMealPlan(safeWorkspaceId);

    const { meals, mealsByDate } = useMemo(() => {
        const sorted = [...rawMeals].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        const byDate = new Map<string, MealPlan[]>();
        for (const meal of sorted) {
            const list = byDate.get(meal.date);
            if (list) {
                list.push(meal);
            } else {
                byDate.set(meal.date, [meal]);
            }
        }
        return { meals: sorted, mealsByDate: byDate };
    }, [rawMeals]);

    const sensors = useSensors(useSensor(PointerSensor, {activationConstraint: {distance: 8}}), useSensor(KeyboardSensor));

    const today = startOfToday();
    const maxPastDate = subDays(today, 60);
    const maxFutureDate = addDays(today, 90);

    const isPrevDisabled = isBefore(weekStart, maxPastDate);
    const isNextDisabled = isAfter(addDays(weekStart, 6), maxFutureDate);

    const nextWeek = () => setCurrentDate(prev => addWeeks(prev, 1));
    const prevWeek = () => setCurrentDate(prev => subWeeks(prev, 1));
    const jumpToToday = () => setCurrentDate(new Date());

    const swipeHandlers = useHorizontalSwipe({
        enabled: !isDraggingMeal && !isDialogOpen,
        onSwipeLeft: () => {
            if (!isNextDisabled) nextWeek();
        },
        onSwipeRight: () => {
            if (!isPrevDisabled) prevWeek();
        },
    });

    const handleDragEnd = (event: DragEndEvent) => {
        setIsDraggingMeal(false);
        const {active, over} = event;
        if (!over || active.id === over.id) return;

        const draggedMealId = active.id as string;
        const targetDateStr = over.id as string;

        const currentMeal = meals.find(m => m.id === draggedMealId);
        if (!currentMeal) return;

        updateMealPlanMutation.mutate({
            mealPlanId: draggedMealId, data: {
                // Parse YYYY-MM-DD in local time to prevent UTC timezone off-by-one shift
                dates: [parseISO(targetDateStr)],
                recipeId: currentMeal.recipe?.id ?? null,
                customName: currentMeal.customName ?? null
            }
        });
    };

    const handleOpenCreateDialog = (date?: Date) => {
        setDialogMode("create");
        setEditingMeal(null);
        setSelectedDateForDialog(date);
        setIsDialogOpen(true);
    };

    const handleOpenEditDialog = (meal: MealPlan) => {
        setDialogMode("edit");
        setEditingMeal(meal);
        setIsDialogOpen(true);
    };

    const handleDeleteMeal = (id: string) => {
        // Use mutate() instead of unhandled mutateAsync() so clicking Undo never causes an unhandled rejection
        deleteMutation.mutate(id);
    };

    const handleDialogSubmit = async (values: MealPlanFormValues) => {
        if (dialogMode === "create") {
            await createMutation.mutateAsync(values);
        } else if (dialogMode === "edit" && editingMeal) {
            await updateMealPlanMutation.mutateAsync({
                mealPlanId: editingMeal.id, data: values
            });
        }
        setIsDialogOpen(false);
    };

    if (isLoading) {
        return (<div className="flex justify-center items-center min-h-[60vh]">
            <Loader2 className="w-6 h-6 animate-spin text-primary"/>
        </div>);
    }

    if (!isValidId || isError) {
        return <WorkspaceErrorState />;
    }

    return (<DndContext
        sensors={sensors}
        onDragStart={() => setIsDraggingMeal(true)}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setIsDraggingMeal(false)}
    >
        <div className="flex flex-1 flex-col max-w-5xl mx-auto space-y-6 w-full">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <PageHeader
                    title={getPageTitle()}
                    description={
                        <>
                            {format(weekStart, isCzech ? "d. MMM" : "MMM d", {locale})} –{" "}
                            {format(addDays(weekStart, 6), isCzech ? "d. MMM yyyy" : "MMM d, yyyy", {locale})}
                        </>
                    }
                />

                <nav aria-label={t("meals.calendarNavAria")}
                     className="flex justify-between gap-1 bg-card border rounded-lg p-1 shadow-sm w-full sm:w-fit">
                    <Button variant="ghost" size="icon-sm" aria-label={t("meals.previousWeek")} onClick={prevWeek} disabled={isPrevDisabled}>
                        <ChevronLeft className="w-4 h-4" aria-hidden="true"/>
                    </Button>
                    <Button variant="ghost" size="sm" onClick={jumpToToday} className="text-xs font-medium px-4">
                        {t("common.today")}
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label={t("meals.nextWeek")} onClick={nextWeek} disabled={isNextDisabled}>
                        <ChevronRight className="w-4 h-4" aria-hidden="true"/>
                    </Button>
                </nav>
            </header>

            <div {...swipeHandlers} className="flex-1">
                <ul className="flex flex-col border border-border/60 rounded-xl overflow-hidden bg-card shadow-sm divide-y divide-border/40"
                    role="list">
                    {weekDays.map((day) => {
                        const isCurrentDay = isToday(day);
                        const dateStr = format(day, "yyyy-MM-dd");
                        const dailyMeals = mealsByDate.get(dateStr) ?? [];

                        return (<DroppableDayRow
                            key={day.toISOString()}
                            day={day}
                            isCurrentDay={isCurrentDay}
                            dailyMeals={dailyMeals}
                            onAddClick={() => handleOpenCreateDialog(day)}
                            onEditMeal={handleOpenEditDialog}
                            onDeleteMeal={handleDeleteMeal}
                            workspaceId={safeWorkspaceId}/>);
                    })}
                </ul>
            </div>
        </div>

        <MealPlanDialog
            key={isDialogOpen ? (editingMeal?.id || selectedDateForDialog?.toISOString() || 'new') : 'closed'}
            mode={dialogMode}
            open={isDialogOpen}
            onOpenChange={setIsDialogOpen}
            initialDate={selectedDateForDialog}
            initialValues={dialogMode === "edit" && editingMeal ? {
                dates: [parseISO(editingMeal.date)],
                customName: editingMeal.customName || "",
                recipeId: editingMeal.recipe?.id || null
            } : undefined}
            onSubmit={handleDialogSubmit}
        />
    </DndContext>);
}