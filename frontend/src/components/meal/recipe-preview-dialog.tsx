import { useEffect } from "react";
import { ChefHat, Loader2, ShoppingCart, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRecipe, useImportRecipeToShopList, useCloneRecipe } from "@/hooks/use-recipes";
import { useAuthStore } from "@/store/authStore";
import { useTranslation } from "react-i18next";

interface RecipePreviewDialogProps {
    recipeId: string | null;
    workspaceId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

function RecipePreviewDialog({ recipeId, workspaceId, open, onOpenChange }: RecipePreviewDialogProps) {
    const { t } = useTranslation();
    const currentUser = useAuthStore((state) => state.user);
    const { data: recipe, isLoading, isError, refetch } = useRecipe(open && recipeId ? recipeId : undefined);

    const importMutation = useImportRecipeToShopList(workspaceId);
    const cloneMutation = useCloneRecipe(workspaceId);

    // Reset clone success state whenever dialog opens for a different recipe
    useEffect(() => {
        cloneMutation.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [recipeId, open]);

    if (!recipeId) return null;

    const isAuthor = recipe?.author.id === currentUser?.id;

    const handleImport = async () => {
        if (!recipeId) return;
        try {
            await importMutation.mutateAsync(recipeId);
            toast.success(t("recipes.ingredientsAdded"));
            onOpenChange(false);
        } catch {
            toast.error(t("recipes.failedImport"));
        }
    };

    const handleClone = async () => {
        if (!recipeId) return;
        try {
            await cloneMutation.mutateAsync(recipeId);
            toast.success(t("recipes.clonedToast"));
        } catch {
            toast.error(t("recipes.failedClone"));
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md gap-2">
                <DialogHeader>
                    <div className="flex items-center gap-2 min-w-0">
                        <ChefHat className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                        <DialogTitle className="truncate">
                            {isLoading || !recipe ? t("recipes.previewTitle") : recipe.name}
                        </DialogTitle>
                    </div>
                    <DialogDescription>
                        {isError ? (
                            t("recipes.failedLoadDetails")
                        ) : isLoading || !recipe ? (
                            t("recipes.loadingDetails")
                        ) : (
                            <>
                                {t("recipes.authorLabel")}{" "}
                                <span className="font-medium text-foreground">{isAuthor ? t("common.you") : recipe.author.name}</span>
                            </>
                        )}
                    </DialogDescription>
                </DialogHeader>

                {isError ? (
                    <div className="flex flex-col items-center justify-center py-6 gap-3 text-center">
                        <p className="text-sm text-destructive">{t("recipes.failedLoadDetails")}</p>
                        <Button variant="outline" size="sm" onClick={() => void refetch()} className="cursor-pointer">
                            {t("common.tryAgain")}
                        </Button>
                    </div>
                ) : isLoading || !recipe ? (
                    <div className="flex justify-center items-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" aria-label={t("recipes.loadingRecipeAria")} />
                    </div>
                ) : (
                    <>
                        <div className="space-y-3 mt-2">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                {t("recipes.ingredientsCount", { count: recipe.ingredients.length })}
                            </h4>
                            <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto pr-1">
                                {recipe.ingredients.map((ing) => (
                                    <Badge key={ing.id} variant="secondary" className="text-xs font-normal py-1 px-2.5">
                                        {ing.name} {ing.amount ? `(${ing.amount})` : ""}
                                    </Badge>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row justify-end gap-2 pt-3 border-t border-border/40">
                            {!isAuthor && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleClone}
                                    disabled={cloneMutation.isPending || cloneMutation.isSuccess}
                                    className="text-xs gap-1.5 cursor-pointer"
                                >
                                    {cloneMutation.isSuccess ? (
                                        <>
                                            <Check className="w-3.5 h-3.5 text-green-500" /> {t("recipes.clonedToCookbook")}
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-3.5 h-3.5" /> {t("recipes.cloneToCookbook")}
                                        </>
                                    )}
                                </Button>
                            )}

                            <Button
                                size="sm"
                                onClick={handleImport}
                                disabled={importMutation.isPending}
                                className="primary-btn-text text-xs gap-1.5 cursor-pointer"
                            >
                                {importMutation.isPending ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <ShoppingCart className="w-3.5 h-3.5" />
                                )}
                                {t("meals.toShoppingList")}
                            </Button>
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

export default RecipePreviewDialog;