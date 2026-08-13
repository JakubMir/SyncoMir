import {useDroppable} from "@dnd-kit/core";
import {format, isBefore, startOfToday} from "date-fns";
import {Plus} from "lucide-react";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";

import type {MealPlan} from "@/types";
import DraggableMealChip from "@/components/meal/draggable-meal-chip.tsx";

interface DroppableDayRowProps {
    day: Date;
    isCurrentDay: boolean;
    dailyMeals: MealPlan[];
    workspaceId: string;
    onAddClick: () => void;
    onEditMeal: (meal: MealPlan) => void;
    onDeleteMeal: (id: string) => void;
}

function DroppableDayRow({
                             day,
                             isCurrentDay,
                             dailyMeals,
                             workspaceId,
                             onAddClick,
                             onEditMeal,
                             onDeleteMeal
                         }: DroppableDayRowProps) {
    const dateStr = format(day, "yyyy-MM-dd");

    const isPastDay = isBefore(day, startOfToday());

    const {isOver, setNodeRef} = useDroppable({
        id: dateStr, data: {date: dateStr}
    });

    return (<li
            ref={setNodeRef}
            className={cn("group flex flex-col md:grid md:grid-cols-[110px_1fr] transition-colors duration-200", isCurrentDay && !isOver ? "bg-primary/5" : "hover:bg-muted/10", isOver && "bg-primary/10 ring-2 ring-primary ring-inset")}
            aria-current={isCurrentDay ? "date" : undefined}
        >
            <div
                className={cn("p-3 md:p-4 flex md:flex-col items-center md:items-start gap-2 border-b md:border-b-0 md:border-r border-border/30", isCurrentDay ? "bg-primary/10" : "bg-muted/20")}>
                <span
                    className={cn("text-sm md:text-xl font-bold tracking-tight", isCurrentDay ? "text-primary" : "text-foreground")}>
                    {format(day, "d.")}
                </span>
                <span
                    className={cn("text-xs font-semibold uppercase tracking-wider", isCurrentDay ? "text-primary" : "text-muted-foreground")}>
                    {format(day, "EEEE")}
                </span>
            </div>

            <div className="p-3 md:p-4 flex flex-wrap items-center gap-2 min-h-16 content-start">
                {dailyMeals.map(meal => (
                    <DraggableMealChip key={meal.id} workspaceId={workspaceId} meal={meal} onEdit={onEditMeal}
                                       onDelete={onDeleteMeal}/>))}

                {!isPastDay && (<Button
                        variant="ghost"
                        size="sm"
                        onClick={onAddClick}
                        aria-label={`Add meal for ${format(day, "EEEE")}`}
                        aria-haspopup="dialog"
                        className="h-8 rounded-full text-muted-foreground opacity-70 group-hover:opacity-100 hover:text-foreground hover:bg-muted"
                    >
                        <Plus className="w-4 h-4 mr-1.5"/>
                        <span className="text-xs font-medium">Add</span>
                    </Button>)}
            </div>
        </li>);
}

export default DroppableDayRow;