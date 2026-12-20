import { Edit2, EllipsisVertical, Loader2, Trash2 } from "lucide-react";
import type { FieldErrors, UseFormRegister, UseFormWatch } from "react-hook-form";

import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import InputField from "@/components/auth/input-field";
import type { RecipeFormValues } from "@/lib/validations/recipe-schema";

interface IngredientItemProps {
    index: number;
    isEditing: boolean;
    register: UseFormRegister<RecipeFormValues>;
    errors: FieldErrors<RecipeFormValues>;
    watch: UseFormWatch<RecipeFormValues>;
    onStartEdit: () => void;
    onSave: () => void;
    onCancel: () => void;
    onRemove: () => void;
    isSubmitting: boolean;
}

function IngredientItem({
                            index,
                            isEditing,
                            register,
                            errors,
                            watch,
                            onStartEdit,
                            onSave,
                            onCancel,
                            onRemove,
                            isSubmitting
                        }: IngredientItemProps) {
    const currentName = watch(`ingredients.${index}.name`);
    const currentAmount = watch(`ingredients.${index}.amount`);

    if (isEditing) {
        return (
            <div className="bg-card border rounded-xl p-4 shadow-xs space-y-3 transition-colors">
                <InputField
                    label=""
                    id={`ing-name-${index}`}
                    type="text"
                    placeholder="Ingredient name (e.g. Flour, Eggs...)"
                    registration={register(`ingredients.${index}.name`)}
                    error={errors.ingredients?.[index]?.name}
                    minLength={1}
                    maxLength={50}
                    disabled={isSubmitting}
                    autoFocus
                />
                <InputField
                    label=""
                    id={`ing-amount-${index}`}
                    type="text"
                    placeholder="Amount (optional)..."
                    registration={register(`ingredients.${index}.amount`)}
                    error={errors.ingredients?.[index]?.amount}
                    maxLength={50}
                    disabled={isSubmitting}
                />
                <div className="grid grid-cols-2 sm:flex sm:flex-row sm:items-center sm:justify-end gap-2 pt-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onCancel}
                        disabled={isSubmitting}
                        className="h-8 text-xs mobile-outline"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={onSave}
                        disabled={isSubmitting}
                        size="sm"
                        className="h-8 text-xs primary-btn-text"
                    >
                        {isSubmitting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" />
                        ) : (
                            "Done"
                        )}
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="group flex items-center justify-between p-3.5 rounded-xl border border-border/50 bg-card hover:border-border transition-colors">
            <div className="flex flex-col min-w-0 flex-1 pr-3">
                <span className="text-sm font-medium text-foreground break-all">
                    {currentName || "Unnamed ingredient"}
                </span>
                {currentAmount && (
                    <span className="text-xs text-muted-foreground break-all mt-0.5">
                        {currentAmount}
                    </span>
                )}
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger
                    aria-label={`Ingredient options for ${currentName || "unnamed ingredient"}`}
                    className="flex items-center justify-center size-7 cursor-pointer hover:bg-muted/50 transition-colors rounded-lg"
                >
                    <EllipsisVertical className="size-4" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem onClick={onStartEdit} className="cursor-pointer gap-2">
                        <Edit2 className="w-4 h-4" /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        onClick={onRemove}
                        className="cursor-pointer gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                    >
                        <Trash2 className="w-4 h-4" /> Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}

export default IngredientItem;