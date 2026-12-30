import {useDraggable} from "@dnd-kit/core";
import {CSS} from "@dnd-kit/utilities";
import {BookOpen, ChefHat, Edit2, EllipsisVertical, GripVertical, ShoppingCart, Trash2} from "lucide-react";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {cn} from "@/lib/utils";
import type {MealPlan} from "@/types";
import {useImportRecipeToShopList} from "@/hooks/use-recipes.ts";
import {useCopyMealToWorkspace} from "@/hooks/use-copy-to-workspace.ts";
import {
    CopyToWorkspaceDialog,
    CopyToWorkspaceMenuItem,
} from "@/components/workspace/copy-to-workspace-action.tsx";
import RecipePreviewDialog from "@/components/meal/recipe-preview-dialog.tsx";
import { useTheme } from "@/components/theme-context.ts";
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
    const {controlsSide, tapItemToAct} = useTheme();
    const isRightControls = controlsSide === "right";
    const [menuOpen, setMenuOpen] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [isCopyOpen, setIsCopyOpen] = useState(false);

    const importMutation = useImportRecipeToShopList(workspaceId);
    const copyMutation = useCopyMealToWorkspace();
    const isBusy = importMutation.isPending || copyMutation.isPending;

    const {attributes, listeners, setNodeRef, transform, isDragging} = useDraggable({
        id: meal.id, data: meal, disabled: isBusy,
    });

    const isRecipe = !!meal.recipe;
    const displayName = meal.recipe?.name || meal.customName || t("meals.deletedRecipe");
    const canTapToOpenMenu = tapItemToAct && !isBusy;

    const style = transform ? {
        transform: CSS.Translate.toString(transform), zIndex: isDragging ? 50 : "auto", opacity: isDragging ? 0.75 : 1,
    } : undefined;

    const handleImportIngredients = async () => {
        if (!meal.recipe?.id || isBusy) return;
        try {
            await importMutation.mutateAsync(meal.recipe.id);
            toast.success(t("recipes.ingredientsAdded"));
        } catch {
            toast.error(t("recipes.failedImport"));
        }
    };

    const dragHandleEl = (
        <button
            type="button"
            data-no-swipe=""
            disabled={isBusy}
            {...listeners}
            {...attributes}
            aria-label={t("meals.moveMealAria", {name: displayName})}
            className={cn(
                "cursor-grab active:cursor-grabbing text-muted-foreground/60 hover:text-foreground p-0.5 touch-none disabled:opacity-50 disabled:pointer-events-none",
                isRightControls ? "-mr-1" : "-ml-1"
            )}
        >
            <GripVertical className="w-3.5 h-3.5" aria-hidden="true"/>
        </button>
    );

    const actionsMenuEl = (
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger
                disabled={isBusy}
                aria-label={t("meals.mealOptionsAria", {name: displayName})}
                className="cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none"
            >
                <EllipsisVertical className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true"/>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-48 max-w-60">
                <DropdownMenuItem disabled={isBusy} className="cursor-pointer gap-2" onClick={() => onEdit(meal)}>
                    <Edit2 className="size-4" aria-hidden="true" />
                    {t("meals.editMeal")}
                </DropdownMenuItem>
                <CopyToWorkspaceMenuItem
                    currentWorkspaceId={workspaceId}
                    disabled={isBusy}
                    onCopyDirect={(targetWorkspace) =>
                        copyMutation.mutate({ targetWorkspace, meal })
                    }
                    onOpenPicker={() => setIsCopyOpen(true)}
                />
                {isRecipe && (<>
                    <DropdownMenuSeparator/>
                    <DropdownMenuItem disabled={isBusy} className="cursor-pointer gap-2" onClick={() => setIsPreviewOpen(true)}>
                        <BookOpen className="size-4" aria-hidden="true" />
                        {t("meals.viewIngredients")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onClick={handleImportIngredients}
                        disabled={isBusy}
                        className="cursor-pointer gap-2"
                    >
                        <ShoppingCart className="size-4" aria-hidden="true" />
                        {t("meals.toShoppingList")}
                    </DropdownMenuItem>
                </>)}
                <DropdownMenuSeparator/>
                <DropdownMenuItem
                    disabled={isBusy}
                    className="cursor-pointer gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                    onClick={() => onDelete(meal.id)}>
                    <Trash2 className="size-4" aria-hidden="true" />
                    {t("common.delete")}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );

    return (<>
        <div ref={setNodeRef} style={style} className="flex items-center">
            <div
                className={cn("group flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-sm font-medium transition-colors outline-none border border-border/50", isRecipe ? "bg-primary/5 text-primary hover:bg-primary/10 border-primary/20" : "bg-muted/40 text-foreground hover:bg-muted/80", isDragging && "ring-2 ring-primary shadow-lg bg-background")}>
                {isRightControls ? actionsMenuEl : dragHandleEl}

                <span
                    className={cn(
                        "inline-flex items-center gap-1.5 min-w-0",
                        canTapToOpenMenu && "cursor-pointer select-none"
                    )}
                    role={canTapToOpenMenu ? "button" : undefined}
                    tabIndex={canTapToOpenMenu ? 0 : undefined}
                    onClick={canTapToOpenMenu ? () => setMenuOpen(true) : undefined}
                    onKeyDown={
                        canTapToOpenMenu
                            ? (e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      setMenuOpen(true);
                                  }
                              }
                            : undefined
                    }
                >
                    {isRecipe && <ChefHat className="w-3.5 h-3.5 shrink-0" aria-hidden="true"/>}
                    <span className="truncate max-w-37.5 md:max-w-45">{displayName}</span>
                    {workspaceBadge}
                </span>

                {isRightControls ? dragHandleEl : actionsMenuEl}
            </div>
        </div>

        {meal.recipe?.id && (<RecipePreviewDialog
            recipeId={meal.recipe.id}
            workspaceId={workspaceId}
            open={isPreviewOpen}
            onOpenChange={setIsPreviewOpen}
        />)}

        <CopyToWorkspaceDialog
            open={isCopyOpen}
            onOpenChange={setIsCopyOpen}
            currentWorkspaceId={workspaceId}
            itemLabel={displayName}
            isPending={copyMutation.isPending}
            onSelectWorkspace={(targetWorkspace) =>
                copyMutation.mutate({ targetWorkspace, meal })
            }
        />
    </>);
}

export default DraggableMealChip;