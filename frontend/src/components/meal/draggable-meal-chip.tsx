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
import type { ReactNode } from "react";
import {useState} from "react";
import {toast} from "sonner";
import {useTranslation} from "react-i18next";

interface DraggableMealChipProps {
    meal: MealPlan;
    workspaceId: string;
    onEdit: (meal: MealPlan) => void;
    onDelete: (id: string) => void;
    workspaceBadge?: ReactNode;
}

function DraggableMealChip({meal, workspaceId, onEdit, onDelete, workspaceBadge}: DraggableMealChipProps) {
    const {t} = useTranslation();
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);

    const {attributes, listeners, setNodeRef, transform, isDragging} = useDraggable({
        id: meal.id, data: meal,
    });

    const importMutation = useImportRecipeToShopList(workspaceId);

    const isRecipe = !!meal.recipe;
    const displayName = meal.recipe?.name || meal.customName || t("meals.deletedRecipe");

    const style = transform ? {
        transform: CSS.Translate.toString(transform), zIndex: isDragging ? 50 : "auto", opacity: isDragging ? 0.75 : 1,
    } : undefined;

    const handleImportIngredients = async () => {
        if (!meal.recipe?.id) return;
        try {
            await importMutation.mutateAsync(meal.recipe.id);
            toast.success(t("recipes.ingredientsAdded"));
        } catch {
            toast.error(t("recipes.failedImport"));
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
                    aria-label={t("meals.moveMealAria", {name: displayName})}
                    className="cursor-grab active:cursor-grabbing text-muted-foreground/60 hover:text-foreground p-0.5 -ml-1 touch-none"
                >
                    <GripVertical className="w-3.5 h-3.5" aria-hidden="true"/>
                </button>

                {isRecipe && <ChefHat className="w-3.5 h-3.5 shrink-0" aria-hidden="true"/>}

                <span className="truncate max-w-37.5 md:max-w-45">{displayName}</span>

                {workspaceBadge}

                <DropdownMenu>
                    <DropdownMenuTrigger aria-label={t("meals.mealOptionsAria", {name: displayName})} className="cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                        <EllipsisVertical className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true"/>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-48">
                        <DropdownMenuItem className="cursor-pointer" onClick={() => onEdit(meal)}>{t("meals.editMeal")}</DropdownMenuItem>
                        {isRecipe && (<>
                            <DropdownMenuSeparator/>
                            <DropdownMenuItem className="cursor-pointer gap-2" onClick={() => setIsPreviewOpen(true)}>{t("meals.viewIngredients")}</DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={handleImportIngredients}
                                disabled={importMutation.isPending}
                                className="cursor-pointer"
                            >
                                {t("meals.toShoppingList")}
                            </DropdownMenuItem>
                        </>)}
                        <DropdownMenuSeparator/>
                        <DropdownMenuItem
                            className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                            onClick={() => onDelete(meal.id)}>
                            {t("common.delete")}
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