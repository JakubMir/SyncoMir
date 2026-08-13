import { ChefHat, Loader2, ShoppingCart, Copy, Check } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRecipe, useImportRecipeToShopList, useCloneRecipe } from "@/hooks/use-recipes";
import { useAuthStore } from "@/store/authStore";

interface RecipePreviewDialogProps {
    recipeId: string | null;
    workspaceId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

function RecipePreviewDialog({ recipeId, workspaceId, open, onOpenChange }: RecipePreviewDialogProps) {
    const currentUser = useAuthStore((state) => state.user);
    const { data: recipe, isLoading } = useRecipe(open && recipeId ? recipeId : undefined);

    const importMutation = useImportRecipeToShopList(workspaceId);
    const cloneMutation = useCloneRecipe(workspaceId);

    if (!recipeId) return null;

    const isAuthor = recipe?.author.id === currentUser?.id;

    const handleImport = async () => {
        if (!recipeId) return;
        await importMutation.mutateAsync(recipeId);
        onOpenChange(false);
    };

    const handleClone = async () => {
        if (!recipeId) return;
        await cloneMutation.mutateAsync(recipeId);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md gap-2">
                {/* DialogHeader s Title a Description jsou montovány VŽDY kvůli A11y */}
                <DialogHeader>
                    <div className="flex items-center gap-2 min-w-0">
                        <ChefHat className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                        <DialogTitle className="truncate">
                            {isLoading || !recipe ? "Recipe Preview" : recipe.name}
                        </DialogTitle>
                    </div>
                    <DialogDescription>
                        {isLoading || !recipe ? (
                            "Loading recipe details..."
                        ) : (
                            <>
                                Author: <span className="font-medium text-foreground">{isAuthor ? "You" : recipe.author.name}</span>
                            </>
                        )}
                    </DialogDescription>
                </DialogHeader>

                {isLoading || !recipe ? (
                    <div className="flex justify-center items-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" aria-label="Loading recipe..." />
                    </div>
                ) : (
                    <>
                        <div className="space-y-3 mt-2">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Ingredients ({recipe.ingredients.length})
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
                                            <Check className="w-3.5 h-3.5 text-green-500" /> Cloned to Cookbook
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-3.5 h-3.5" /> Clone to My Cookbook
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
                                To Shopping List
                            </Button>
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

export default RecipePreviewDialog;