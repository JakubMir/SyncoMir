import {useRef} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {useFieldArray, useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {ArrowLeft, Loader2} from "lucide-react";

import {Button} from "@/components/ui/button";
import {Card, CardContent} from "@/components/ui/card";
import {type RecipeFormValues, recipeSchema} from "@/lib/validations/recipe-schema";
import InputField from "@/components/auth/input-field";
import {useCreateRecipe, useRecipe, useUpdateRecipe} from "@/hooks/use-recipes";
import {ROUTES} from "@/config/routes";
import {preventSubmitOnEnterKey} from "@/lib/utils";
import IngredientItem from "@/components/recipe/ingredient-item";
import {useSingleItemEdit} from "@/hooks/use-single-item-edit";

function RecipeEditorPage() {
    const navigate = useNavigate();
    const {recipeId} = useParams<{ recipeId: string }>();
    const isEditMode = !!recipeId;

    const {data: existingRecipe, isLoading: isLoadingRecipe} = useRecipe(recipeId);
    const createMutation = useCreateRecipe();
    const updateMutation = useUpdateRecipe();

    const {editingId, startEditing, stopEditing, isEditing} = useSingleItemEdit();

    const pendingNewEditRef = useRef<boolean>(!isEditMode);

    const {
        register, control, handleSubmit, watch, trigger, formState: {errors, isSubmitting}
    } = useForm<RecipeFormValues>({
        resolver: zodResolver(recipeSchema), values: existingRecipe ? {
            name: existingRecipe.name, ingredients: existingRecipe.ingredients.map(ing => ({
                name: ing.name, amount: ing.amount || ""
            }))
        } : undefined, defaultValues: {
            name: "", ingredients: [{name: "", amount: ""}]
        }
    });

    const {fields, prepend, remove} = useFieldArray({
        control, name: "ingredients"
    });

    if (pendingNewEditRef.current && fields.length > 0) {
        pendingNewEditRef.current = false;
        startEditing(fields[0].id);
    }

    const validateCurrentEditing = async (): Promise<boolean> => {
        if (!editingId) return true;
        const currentIndex = fields.findIndex(f => f.id === editingId);
        if (currentIndex === -1) return true;

        return await trigger(`ingredients.${currentIndex}.name`);
    };

    const handleAddIngredient = async () => {
        if (fields.length >= 50 || isSubmitting) return;

        const isValid = await validateCurrentEditing();
        if (!isValid) return;

        pendingNewEditRef.current = true;
        prepend({name: "", amount: ""});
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
        const currentName = watch(`ingredients.${index}.name`);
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

        if (isEditMode && recipeId) {
            await updateMutation.mutateAsync({recipeId, data: payload});
        } else {
            await createMutation.mutateAsync(payload);
        }
        navigate(ROUTES.RECIPES);
    };

    if (isEditMode && isLoadingRecipe) {
        return (<div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-6 h-6 animate-spin text-primary"/>
            </div>);
    }

    return (<div className="max-w-3xl mx-auto space-y-4 w-full">
            <div className="flex flex-col items-start justify-between">
                <Button
                    variant="link"
                    onClick={() => navigate(ROUTES.RECIPES)}
                    className="text-muted-foreground hover:text-foreground gap-2 pl-0 cursor-pointer"
                >
                    <ArrowLeft className="w-4 h-4"/> Back to Recipes
                </Button>
                <h1 className="text-2xl font-bold tracking-tight">
                    {isEditMode ? "Edit Recipe" : "Create New Recipe"}
                </h1>
            </div>

            <form onSubmit={handleSubmit(handleFormSubmit)} onKeyDown={preventSubmitOnEnterKey}>
                <Card className="border-border/60 shadow-sm">
                    <CardContent className="space-y-6 pt-6">
                        <InputField
                            label="Recipe Name"
                            id="name"
                            type="text"
                            placeholder="e.g. Spaghetti Bolognese"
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
                                    <h3 className="text-sm font-medium">Ingredients ({fields.length}/50)</h3>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleAddIngredient}
                                    disabled={isSubmitting || fields.length >= 50}
                                    className="gap-1 text-xs cursor-pointer"
                                >
                                    Add Ingredient
                                </Button>
                            </div>

                            {errors.ingredients?.root && (
                                <p className="text-sm text-destructive font-medium">{errors.ingredients.root.message}</p>)}

                            <div className="space-y-3">
                                {fields.map((field, index) => (<IngredientItem
                                        key={field.id}
                                        index={index}
                                        isEditing={isEditing(field.id)}
                                        register={register}
                                        errors={errors}
                                        watch={watch}
                                        onStartEdit={() => handleStartEdit(field.id)}
                                        onSave={() => handleSaveIngredient(index)}
                                        onCancel={() => handleCancelIngredient(index)}
                                        onRemove={() => {
                                            if (isEditing(field.id)) stopEditing();
                                            remove(index);
                                        }}
                                        isSubmitting={isSubmitting}
                                    />))}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-4 border-t border-border/50 grid grid-cols-2 sm:flex sm:flex-row">
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => navigate(ROUTES.RECIPES)}
                                disabled={isSubmitting}
                                className="cursor-pointer mobile-outline"
                            >
                                Cancel
                            </Button>
                            <Button type="submit" className="primary-btn-text gap-2 cursor-pointer"
                                    disabled={isSubmitting}>
                                {isSubmitting ? (<Loader2
                                        className="w-4 h-4 animate-spin"/>) : isEditMode ? ("Save Changes") : ("Create Recipe")}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </form>
        </div>);
}

export default RecipeEditorPage;