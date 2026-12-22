import {useState} from "react";
import {ChefHat, Edit2, EllipsisVertical, Loader2, Plus, Search, ShoppingCart, Trash2} from "lucide-react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {Badge} from "@/components/ui/badge";
import {useDeleteRecipe, useImportRecipeToShopList, useRecipes} from "@/hooks/use-recipes";
import {useWorkspaces} from "@/hooks/use-workspaces";
import {Link, useNavigate} from "react-router-dom";
import {buildRoute, getPageTitle, ROUTES} from "@/config/routes.ts";
import type {RecipeIngredientResponse, RecipeResponse} from "@/types";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu.tsx";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from "@/components/ui/alert-dialog.tsx";
import {PageHeader} from "@/components/layout/page-header.tsx";
import {useTranslation} from "react-i18next";

function RecipesPage() {
    const {t} = useTranslation();
    const navigate = useNavigate();
    const {data: recipes = [], isLoading, isError} = useRecipes();
    const {data: workspaces = []} = useWorkspaces();
    const deleteMutation = useDeleteRecipe();

    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("");
    const activeWorkspaceId = selectedWorkspaceId && workspaces.some(w => w.id === selectedWorkspaceId)
        ? selectedWorkspaceId
        : (workspaces.length > 0 ? workspaces[0].id : "");
    const importMutation = useImportRecipeToShopList(activeWorkspaceId);

    const [searchQuery, setSearchQuery] = useState("");

    const [recipeToDelete, setRecipeToDelete] = useState<RecipeResponse | null>(null);

    const filteredRecipes = recipes.filter(r => r.name.toLowerCase().includes(searchQuery.toLowerCase()) || r.ingredients.some(ing => ing.name.toLowerCase().includes(searchQuery.toLowerCase())));

    const handleConfirmDelete = async () => {
        if (!recipeToDelete) return;
        try {
            await deleteMutation.mutateAsync(recipeToDelete.id);
            setRecipeToDelete(null);
            toast.success(t("recipes.deletedToast"));
        } catch {
            toast.error(t("recipes.failedDelete"));
        }
    };

    const handleImportToShopList = async (recipeId: string) => {
        if (!activeWorkspaceId) return;
        try {
            await importMutation.mutateAsync(recipeId);
            const targetWsName = workspaces.find(w => w.id === activeWorkspaceId)?.name;
            toast.success(
                targetWsName
                    ? t("recipes.ingredientsAddedTo", {workspace: targetWsName})
                    : t("recipes.ingredientsAdded")
            );
        } catch {
            toast.error(t("recipes.failedImport"));
        }
    };

    function getVisibleIngredients(ingredients: RecipeIngredientResponse[], maxChars = 25) {
        const visible: RecipeIngredientResponse[] = [];
        let currentCharCount = 0;

        for (const ing of ingredients) {
            const labelLength = ing.name.length + (ing.amount ? ing.amount.length + 3 : 0);

            if (visible.length > 0 && currentCharCount + labelLength > maxChars) {
                break;
            }

            visible.push(ing);
            currentCharCount += labelLength;

            if (currentCharCount >= maxChars || visible.length >= 3) {
                break;
            }
        }

        return {
            visible, remainingCount: ingredients.length - visible.length
        };
    }

    if (isLoading) {
        return (<div className="flex justify-center items-center min-h-[60vh]">
            <Loader2 className="w-6 h-6 animate-spin text-primary"/>
        </div>);
    }

    if (isError) {
        return (
            <div className="max-w-5xl mx-auto py-12 text-center space-y-2">
                <p className="text-sm text-destructive font-medium">{t("recipes.failedLoad")}</p>
            </div>
        );
    }

    return (<div className="max-w-5xl mx-auto space-y-6 w-full">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <PageHeader
                title={getPageTitle()}
                description={t("recipes.manageDesc")}
            />
            <Button asChild className="primary-btn-text">
                <Link to={ROUTES.RECIPES_NEW}>
                    <Plus className="w-4 h-4 mr-1.5" aria-hidden="true"/> {t("recipes.createRecipe")}
                </Link>
            </Button>
        </header>

        <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
                <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                <Input
                    type="search"
                    aria-label={t("recipes.searchAria")}
                    placeholder={t("recipes.searchPlaceholder")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 bg-card border-border/60"
                />
            </div>
            {workspaces.length > 1 && (
                <select
                    aria-label={t("recipes.targetWorkspaceAria")}
                    value={activeWorkspaceId}
                    onChange={(e) => setSelectedWorkspaceId(e.target.value)}
                    className="h-9 rounded-md border border-border/60 bg-card text-foreground px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    {workspaces.map((ws) => (
                        <option key={ws.id} value={ws.id}>
                            {t("recipes.importTo", {name: ws.name})}
                        </option>
                    ))}
                </select>
            )}
        </div>

        {filteredRecipes.length === 0 ? (<div className="text-center py-12 border border-dashed rounded-xl">
            <ChefHat className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50"/>
            <p className="text-sm text-muted-foreground">{t("recipes.emptyState")}</p>
        </div>) : (<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRecipes.map((recipe) => {
                const {visible, remainingCount} = getVisibleIngredients(recipe.ingredients, 25);

                return (<Card key={recipe.id}
                              className="flex flex-col justify-between border-border/60 shadow-sm hover:border-border transition-colors gap-2">
                    <CardHeader className="pb-3">
                        {/* Wrapper and CardTitle must have min-w-0 to truncate long text */}
                        <div className="flex items-center justify-between gap-2 min-w-0">
                            <CardTitle className="text-lg font-semibold flex flex-1 items-center gap-2 min-w-0">
                                <ChefHat className="w-5 h-5 text-primary shrink-0"/>
                                <span className="truncate">{recipe.name}</span>
                            </CardTitle>
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    className="flex items-center justify-center shrink-0 size-7 cursor-pointer text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors rounded-lg"
                                    aria-label={t("recipes.optionsAria")}>
                                    <EllipsisVertical className="size-4"/>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-40">
                                    <DropdownMenuItem onClick={() => navigate(buildRoute.recipeEdit(recipe.id))}
                                                      className="cursor-pointer gap-2">
                                        <Edit2 className="w-4 h-4"/> {t("common.edit")}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator/>
                                    <DropdownMenuItem
                                        onClick={() => setRecipeToDelete(recipe)}
                                        className="cursor-pointer gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                                    >
                                        <Trash2 className="w-4 h-4"/> {t("common.delete")}
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4 min-w-0">
                        <div className="flex flex-nowrap items-center gap-1.5 min-w-0 w-full overflow-hidden">
                            {visible.map((ing) => {
                                const fullLabel = `${ing.name}${ing.amount ? ` (${ing.amount})` : ""}`;
                                return (<Badge
                                    key={ing.id}
                                    variant="secondary"
                                    title={fullLabel}
                                    className="text-xs font-normal max-w-40 min-w-0 truncate flex-initial block"
                                >
                                    {fullLabel}
                                </Badge>);
                            })}
                            {remainingCount > 0 && (<Badge
                                variant="outline"
                                className="text-xs font-normal shrink-0 text-muted-foreground border-border/60"
                            >
                                {t("recipes.moreIngredients", {count: remainingCount})}
                            </Badge>)}
                        </div>
                        {activeWorkspaceId && recipe.ingredients.length > 0 && (<Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleImportToShopList(recipe.id)}
                            disabled={importMutation.isPending}
                            className="w-full text-xs gap-1.5 border-border/60"
                        >
                            <ShoppingCart className="w-3.5 h-3.5"/>
                            {t("recipes.importToShoppingList")}
                        </Button>)}
                    </CardContent>
                </Card>);
            })}
            <AlertDialog open={!!recipeToDelete} onOpenChange={(open) => !open && setRecipeToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="truncate max-w-full">{t("recipes.deleteDialogTitle", {name: recipeToDelete?.name})}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t("recipes.deleteDialogDesc")}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleteMutation.isPending}>{t("common.cancel")}</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleConfirmDelete}
                            disabled={deleteMutation.isPending}
                            variant="destructive"
                        >
                            {deleteMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                            {t("recipes.deleteRecipeButton")}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>)}
    </div>);
}

export default RecipesPage;