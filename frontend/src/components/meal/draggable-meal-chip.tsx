import {useDraggable} from "@dnd-kit/core";
import {CSS} from "@dnd-kit/utilities";
import {ChefHat, EllipsisVertical, GripVertical} from "lucide-react";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {cn} from "@/lib/utils";
import type {MealPlan} from "@/types";
import {useImportRecipeToShopList} from "@/hooks/use-recipes.ts";
import RecipePreviewDialog from "@/components/meal/recipe-preview-dialog.tsx";
import {useState} from "react";
import {toast} from "sonner";

interface DraggableMealChipProps {
    meal: MealPlan;
    workspaceId: string;
    onEdit: (meal: MealPlan) => void;
    onDelete: (id: string) => void;
}

function DraggableMealChip({meal, workspaceId, onEdit, onDelete}: DraggableMealChipProps) {
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);

    const {attributes, listeners, setNodeRef, transform, isDragging} = useDraggable({
        id: meal.id, data: meal,
    });

    const importMutation = useImportRecipeToShopList(workspaceId);

    const isRecipe = !!meal.recipe;
    const displayName = meal.recipe?.name || meal.customName || "Deleted recipe";

    const style = transform ? {
        transform: CSS.Translate.toString(transform), zIndex: isDragging ? 50 : "auto", opacity: isDragging ? 0.75 : 1,
    } : undefined;

    const handleImportIngredients = async () => {
        if (!meal.recipe?.id) return;
        try {
            await importMutation.mutateAsync(meal.recipe.id);
            toast.success("Ingredients added to shopping list");
        } catch {
            toast.error("Failed to import ingredients");
        }
    };

    return (<>
        <div ref={setNodeRef} style={style} className="flex items-center">
            <div
                className={cn("group flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-sm font-medium transition-colors outline-none border border-border/50", isRecipe ? "bg-primary/5 text-primary hover:bg-primary/10 border-primary/20" : "bg-muted/40 text-foreground hover:bg-muted/80", isDragging && "ring-2 ring-primary shadow-lg bg-background")}>
                <button
                    type="button"
                    {...listeners}
                    {...attributes}
                    aria-label={`Move meal ${displayName}`}
                    className="cursor-grab active:cursor-grabbing text-muted-foreground/60 hover:text-foreground p-0.5 -ml-1 touch-none"
                >
                    <GripVertical className="w-3.5 h-3.5" aria-hidden="true"/>
                </button>

                {isRecipe && <ChefHat className="w-3.5 h-3.5 shrink-0" aria-hidden="true"/>}

                <span className="truncate max-w-37.5 md:max-w-45">{displayName}</span>

                <DropdownMenu>
                    <DropdownMenuTrigger aria-label={`Meal options for ${displayName}`} className="cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <EllipsisVertical className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true"/>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-48">
                        <DropdownMenuItem className="cursor-pointer" onClick={() => onEdit(meal)}>Edit
                            meal</DropdownMenuItem>
                        {isRecipe && (<>
                            <DropdownMenuSeparator/>
                            <DropdownMenuItem className="cursor-pointer gap-2" onClick={() => setIsPreviewOpen(true)}>View
                                ingredients</DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={handleImportIngredients}
                                disabled={importMutation.isPending}
                                className="cursor-pointer"
                            >
                                To shopping list
                            </DropdownMenuItem>
                        </>)}
                        <DropdownMenuSeparator/>
                        <DropdownMenuItem
                            className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                            onClick={() => onDelete(meal.id)}>
                            Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>

        {meal.recipe?.id && (<RecipePreviewDialog
            recipeId={meal.recipe.id}
            workspaceId={workspaceId}
            open={isPreviewOpen}
            onOpenChange={setIsPreviewOpen}
        />)}
    </>);
}

export default DraggableMealChip;