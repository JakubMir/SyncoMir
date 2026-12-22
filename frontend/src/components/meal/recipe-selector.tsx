import { useState } from "react";
import { ChefHat, ChevronsUpDown, Plus } from "lucide-react";
import { useRecipes } from "@/hooks/use-recipes";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { useTranslation } from "react-i18next";

interface RecipeSelectorProps {
    recipeId: string | null;
    customName: string | null;
    onChange: (recipeId: string | null, customName: string | null) => void;
    disabled?: boolean;
}

function RecipeSelector({ recipeId, customName, onChange, disabled }: RecipeSelectorProps) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [inputValue, setInputValue] = useState("");
    const { data: recipes = [], isLoading } = useRecipes();

    const selectedRecipe = recipes.find(r => r.id === recipeId);
    const displayValue = selectedRecipe?.name || customName || "";

    const handleSelectRecipe = (id: string) => {
        onChange(id, null);
        setOpen(false);
        setInputValue("");
    };

    const handleCustomName = (name: string) => {
        onChange(null, name.trim());
        setOpen(false);
        setInputValue("");
    };

    const showCustomOption = inputValue.trim().length > 0 &&
        !recipes.some(r => r.name.toLowerCase() === inputValue.trim().toLowerCase());

    return (
        <div className="flex flex-col gap-2 w-full min-w-0">
            <Label className="text-sm font-medium">{t("meals.mealNameLabel")}</Label>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        disabled={disabled}
                        className={cn(
                            "w-full min-w-0 max-w-full justify-between font-normal hover:bg-background border-input bg-background/50 h-10 px-3 overflow-hidden",
                            !displayValue && "text-muted-foreground"
                        )}
                    >
                        <span className="truncate text-left flex-1 min-w-0 pr-2">
                            {displayValue ? displayValue : t("meals.mealNamePlaceholder")}
                        </span>
                        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] p-0 overflow-hidden"
                    align="start"
                >
                    <Command shouldFilter={false} className="w-full min-w-0 overflow-hidden">
                        <CommandInput
                            placeholder={t("meals.searchRecipesPlaceholder")}
                            value={inputValue}
                            onValueChange={setInputValue}
                            maxLength={100}
                        />
                        <CommandList className="max-h-60 overflow-y-auto min-w-0">
                            <CommandEmpty className="py-3 text-center text-sm text-muted-foreground">
                                {isLoading ? t("meals.loadingRecipes") : t("meals.typeCustomMeal")}
                            </CommandEmpty>

                            {showCustomOption && (
                                <CommandGroup heading={t("meals.customMealGroup")}>
                                    <CommandItem
                                        value={inputValue}
                                        onSelect={() => handleCustomName(inputValue)}
                                        className="cursor-pointer  min-w-0"
                                    >
                                        <Plus className="mr-0 h-4 w-4 shrink-0" />
                                        <span className="truncate flex-1 min-w-0">{t("meals.useCustomMeal", { name: inputValue })}</span>
                                    </CommandItem>
                                </CommandGroup>
                            )}

                            {recipes.length > 0 && (
                                <CommandGroup heading={t("meals.yourRecipesGroup")}>
                                    {recipes
                                        .filter(r => r.name.toLowerCase().includes(inputValue.toLowerCase()))
                                        .map((recipe) => (
                                            <CommandItem
                                                key={recipe.id}
                                                value={recipe.name}
                                                data-checked={recipeId === recipe.id}
                                                onSelect={() => handleSelectRecipe(recipe.id)}
                                                className="cursor-pointer gap-2 py-2"
                                            >
                                                <div className="flex items-center gap-2 min-w-0 pr-2 overflow-hidden">
                                                    <ChefHat className="h-4 w-4 text-muted-foreground shrink-0" />
                                                    <span className="truncate min-w-0 flex-1">{recipe.name}</span>
                                                </div>
                                            </CommandItem>
                                        ))}
                                </CommandGroup>
                            )}
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        </div>
    );
}

export default RecipeSelector;