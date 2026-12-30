import {useEffect, useRef} from "react";
import {Link, useNavigate, useParams} from "react-router-dom";
import {FormProvider, useFieldArray, useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {ArrowLeft, Loader2} from "lucide-react";
import {toast} from "sonner";

import {Button} from "@/components/ui/button";
import {Card, CardContent} from "@/components/ui/card";
import {type RecipeFormValues, recipeSchema} from "@/lib/validations/recipe-schema";
import InputField from "@/components/auth/input-field";
import {useCreateRecipe, useRecipe, useUpdateRecipe} from "@/hooks/use-recipes";
import {ROUTES} from "@/config/routes";
import {preventSubmitOnEnterKey} from "@/lib/utils";
import IngredientItem from "@/components/recipe/ingredient-item";
import {useSingleItemEdit} from "@/hooks/use-single-item-edit";
import {useTranslation} from "react-i18next";

function RecipeEditorPage() {
    const {t} = useTranslation();
    const navigate = useNavigate();
    const {recipeId} = useParams<{ recipeId: string }>();
    const isEditMode = !!recipeId;

    const {data: existingRecipe, isLoading: isLoadingRecipe, isError: isRecipeError} = useRecipe(recipeId);
    const createMutation = useCreateRecipe();
    const updateMutation = useUpdateRecipe();

    const {editingId, startEditing, stopEditing, isEditing} = useSingleItemEdit();

    const pendingNewEditRef = useRef<boolean>(!isEditMode);
    const isAddingIngredientRef = useRef<boolean>(false);

    const form = useForm<RecipeFormValues>({
        resolver: zodResolver(recipeSchema),
        values: existingRecipe ? {
            name: existingRecipe.name, ingredients: existingRecipe.ingredients.map(ing => ({
                name: ing.name, amount: ing.amount || ""
            }))
        } : undefined,
        resetOptions: { keepDirtyValues: true },
        defaultValues: {
            name: "", ingredients: [{name: "", amount: ""}]
        }
    });

    const {
        register, control, handleSubmit, getValues, trigger, formState: {errors, isSubmitting}
    } = form;

    const {fields, prepend, remove} = useFieldArray({
        control, name: "ingredients"
    });

    // Defer starting edit on newly prepended ingredient to an effect (avoids setState during render)
    useEffect(() => {
        if (pendingNewEditRef.current && fields.length > 0) {
            pendingNewEditRef.current = false;
            startEditing(fields[0].id);
        }
    }, [fields, startEditing]);

    const validateCurrentEditing = async (): Promise<boolean> => {
        if (!editingId) return true;
        const currentIndex = fields.findIndex(f => f.id === editingId);
        if (currentIndex === -1) return true;

        return await trigger(`ingredients.${currentIndex}.name`);
    };

    const handleAddIngredient = async () => {
        if (fields.length >= 50 || isSubmitting || isAddingIngredientRef.current) return;
        isAddingIngredientRef.current = true;
        try {
            const isValid = await validateCurrentEditing();
            if (!isValid) return;

            pendingNewEditRef.current = true;
            prepend({name: "", amount: ""});
        } finally {
            isAddingIngredientRef.current = false;
        }
    };

    const handleStartEdit = async (fieldId: string) => {
        if (isEditing(fieldId)) return;

        const isValid = await validateCurrentEditing();
        if (!isValid) return;

        startEditing(fieldId);
    };

    const handleSaveIngredient = async (index: number) => {
        const isValid = await trigger(`ingredients.${index}.name`);
        if (isValid) {
            stopEditing();
        }
    };

    const handleCancelIngredient = (index: number) => {
        const currentName = getValues(`ingredients.${index}.name`);
        if (!currentName || currentName.trim() === "") {
            remove(index);
        }
        stopEditing();
    };

    const handleFormSubmit = async (values: RecipeFormValues) => {
        const isValid = await validateCurrentEditing();
        if (!isValid) return;

        const payload = {
            name: values.name, ingredients: values.ingredients.map(ing => ({
                name: ing.name, amount: ing.amount || null
            }))
        };

        try {
            if (isEditMode && recipeId) {
                await updateMutation.mutateAsync({recipeId, data: payload});
            } else {
                await createMutation.mutateAsync(payload);
            }
            navigate(ROUTES.RECIPES);
        } catch {
            toast.error(isEditMode ? t("recipes.failedUpdate") : t("recipes.failedCreate"));
        }
    };

    if (isEditMode && isLoadingRecipe) {
        return (<div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-6 h-6 animate-spin text-primary"/>
            </div>);
    }

    if (isEditMode && (isRecipeError || !existingRecipe)) {
        return (
            <div className="max-w-3xl mx-auto py-12 text-center space-y-4">
                <h1 className="text-xl font-semibold">{t("recipes.notFoundTitle")}</h1>
                <p className="text-sm text-muted-foreground">{t("recipes.notFoundDesc")}</p>
                <Button variant="outline" asChild>
                    <Link to={ROUTES.RECIPES}>{t("recipes.backToRecipes")}</Link>
                </Button>
            </div>
        );
    }

    return (<div className="max-w-3xl mx-auto space-y-4 w-full">
            <div className="flex flex-col items-start justify-between">
                <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="mb-3 gap-1.5 border-border/70 text-foreground"
                >
                    <Link to={ROUTES.RECIPES}>
                        <ArrowLeft className="w-4 h-4" aria-hidden="true"/> {t("recipes.backToRecipes")}
                    </Link>
                </Button>
                <h1 className="text-2xl font-bold tracking-tight">
                    {isEditMode ? t("recipes.editRecipeTitle") : t("recipes.createNewRecipeTitle")}
                </h1>
            </div>

            <FormProvider {...form}>
                <form onSubmit={handleSubmit(handleFormSubmit)} onKeyDown={preventSubmitOnEnterKey}>
                    <Card className="border-border/60 shadow-sm">
                        <CardContent className="space-y-6 pt-6">
                            <InputField
                                label={t("recipes.recipeNameLabel")}
                                id="name"
                                type="text"
                                placeholder={t("recipes.recipeNamePlaceholder")}
                                registration={register("name")}
                                error={errors.name}
                                minLength={1}
                                maxLength={50}
                                disabled={isSubmitting}
                                autoFocus
                            />

                            <div className="space-y-4 pt-2">
                                <div className="flex items-center justify-between border-b border-border/50 pb-2">
                                    <div>
                                        <h2 className="text-sm font-medium tabular-nums">{t("recipes.ingredientsLimit", {count: fields.length})}</h2>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={handleAddIngredient}
                                        disabled={isSubmitting || fields.length >= 50}
                                        className="gap-1 text-xs cursor-pointer"
                                    >
                                        {t("recipes.addIngredient")}
                                    </Button>
                                </div>

                                {errors.ingredients?.root && (
                                    <p className="text-sm text-destructive font-medium">{errors.ingredients.root.message}</p>)}

                                <div className="space-y-3">
                                    {fields.map((field, index) => (<IngredientItem
                                            key={field.id}
                                            index={index}
                                            isEditing={isEditing(field.id)}
                                            onStartEdit={() => handleStartEdit(field.id)}
                                            onSave={() => handleSaveIngredient(index)}
                                            onCancel={() => handleCancelIngredient(index)}
                                            onRemove={() => {
                                                if (isEditing(field.id)) stopEditing();
                                                remove(index);
                                            }}
                                        />))}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 sm:flex sm:flex-row sm:justify-end gap-3 pt-4 border-t border-border/50">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => navigate(ROUTES.RECIPES)}
                                    disabled={isSubmitting}
                                    className="cursor-pointer mobile-outline"
                                >
                                    {t("common.cancel")}
                                </Button>
                                <Button type="submit" className="primary-btn-text gap-2 cursor-pointer"
                                        disabled={isSubmitting}>
                                    {isSubmitting ? (<Loader2
                                            className="w-4 h-4 animate-spin"/>) : isEditMode ? t("common.saveChanges") : t("recipes.createRecipe")}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </form>
            </FormProvider>
        </div>);
}

export default RecipeEditorPage;