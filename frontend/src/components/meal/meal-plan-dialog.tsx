import type { ReactNode } from "react";
import {useState} from "react";
import {useForm, useWatch} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {ArrowLeft, CalendarDays, CalendarIcon, Loader2} from "lucide-react";
import {addDays, eachDayOfInterval, format, startOfToday} from "date-fns";
import type {DateRange} from "react-day-picker";
import {toast} from "sonner";

import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import {Button} from "@/components/ui/button";
import {Calendar} from "@/components/ui/calendar";
import {Label} from "@/components/ui/label";
import {type MealPlanFormValues, mealPlanSchema} from "@/lib/validations/meal-plan-schema";
import {preventSubmitOnEnterKey} from "@/lib/utils";
import RecipeSelector from "@/components/meal/recipe-selector";
import {useTranslation} from "react-i18next";
import {getDateFnsLocale} from "@/i18n";

interface MealPlanDialogProps {
    mode: "create" | "edit";
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialDate?: Date;
    initialValues?: MealPlanFormValues;
    headerSlot?: ReactNode;
    onSubmit: (values: MealPlanFormValues) => Promise<void> | void;
}

function MealPlanDialog({mode, open, onOpenChange, initialDate, initialValues, headerSlot, onSubmit}: MealPlanDialogProps) {
    const {t, i18n} = useTranslation();
    const locale = getDateFnsLocale(i18n.language);
    const isCzech = i18n.language.startsWith("cs");
    const [step, setStep] = useState<"detail" | "batch">("detail");

    const defaultValues: MealPlanFormValues = mode === "edit" && initialValues ? initialValues : {
        dates: [initialDate || new Date()],
        customName: "",
        recipeId: null,
    };

    const {
        control, handleSubmit, setValue, trigger, formState: {errors, isSubmitting}
    } = useForm<MealPlanFormValues>({
        resolver: zodResolver(mealPlanSchema), defaultValues
    });

    const watchedDates = useWatch({control, name: "dates"});
    const selectedDates = watchedDates ?? [];
    const singleDate = selectedDates[0] || undefined;

    const watchRecipeId = useWatch({control, name: "recipeId"});
    const watchCustomName = useWatch({control, name: "customName"});

    const selectedRange: DateRange | undefined = selectedDates.length > 0 ? {
        from: selectedDates[0], to: selectedDates.length > 1 ? selectedDates[selectedDates.length - 1] : undefined
    } : undefined;

    const commonProps = {
        fixedWeeks: true,
        weekStartsOn: 1 as const,
        locale,
        startMonth: startOfToday(),
        endMonth: addDays(startOfToday(), 90),
        disabled: mode === "create" ? { before: startOfToday() } : undefined,
        className: "bigger-calendar bg-background/20 border w-full pointer-events-auto rounded-xl",
    };

    const handleSwitchToBatch = async () => {
        const isValid = await trigger(["customName", "recipeId"]);
        if (isValid) {
            setStep("batch");
        }
    };

    const handleFormSubmit = async (values: MealPlanFormValues) => {
        try {
            await onSubmit(values);
            onOpenChange(false);
        } catch (error) {
            console.error("Failed to save meal plan", error);
            toast.error(t("meals.failedSave"));
        }
    };

    const handleRangeSelect = (range: DateRange | undefined) => {
        if (!range) {
            setValue("dates", [], {shouldValidate: true});
            return;
        }

        if (range.from && range.to) {
            const days = eachDayOfInterval({start: range.from, end: range.to});
            setValue("dates", days.slice(0, 30), {shouldValidate: true});
        } else if (range.from) {
            setValue("dates", [range.from], {shouldValidate: true});
        }
    };

    const handleSingleSelect = (date: Date | undefined) => {
        if (!date) {
            setValue("dates", [], { shouldValidate: true });
        } else {
            setValue("dates", [date], { shouldValidate: true });
        }
    };

    const handleDialogOpenChange = (nextOpen: boolean) => {
        if (!nextOpen && isSubmitting) return;
        if (!nextOpen) {
            setStep("detail");
        }
        onOpenChange(nextOpen);
    };

    const selectedDayDisplay = selectedDates.length > 0
        ? format(selectedDates[0], isCzech ? "EEEE, d. MMMM yyyy" : "EEEE, MMMM d, yyyy", {locale})
        : "";

    return (<Dialog open={open} onOpenChange={handleDialogOpenChange}>
            <DialogContent className="sm:max-w-md w-full min-w-0 p-4 overflow-hidden" showCloseButton={false}>
                <DialogHeader className="min-w-0">
                    {step === "batch" ? (<div className="flex items-center gap-2 min-w-0">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label={t("meals.backToDetails")}
                                onClick={() => setStep("detail")}
                                className="h-7 w-7 shrink-0 rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                                <ArrowLeft className="w-7 h-7" aria-hidden="true"/>
                            </Button>
                            <DialogTitle className="text-base truncate">{t("meals.selectDates")}</DialogTitle>
                        </div>) : (<DialogTitle
                            className="truncate">{mode === "create" ? t("meals.planMeal") : t("meals.editMealTitle")}</DialogTitle>)}

                    <DialogDescription className="truncate min-w-0">
                        {step === "detail" ? t("meals.scheduledFor", {date: selectedDayDisplay}) : t("meals.selectDatesDesc")}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(handleFormSubmit)} onKeyDown={preventSubmitOnEnterKey}
                      className="space-y-5 mt-1 min-w-0 w-full overflow-hidden">
                    {step === "detail" ? (<div className="space-y-4 min-w-0 w-full">
                            {headerSlot}
                            <RecipeSelector
                                recipeId={watchRecipeId ?? null}
                                customName={watchCustomName ?? null}
                                onChange={(id, custom) => {
                                    setValue("recipeId", id, {shouldValidate: true});
                                    setValue("customName", custom, {shouldValidate: true});
                                }}
                                disabled={isSubmitting}
                            />
                            {errors.customName && (<p className="text-sm text-destructive font-medium mt-1 pl-1">
                                    {errors.customName.message}
                                </p>)}

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleSwitchToBatch}
                                className="w-full text-xs gap-2 border-dashed text-muted-foreground hover:text-foreground h-9 mt-2 cursor-pointer"
                            >
                                <CalendarDays className="w-4 h-4 shrink-0"/>
                                <span className="truncate">
                                    {mode === "create" ? t("meals.batchCookingButton") : t("meals.changeDateButton")}
                                </span>
                            </Button>
                        </div>) : (<div className="space-y-3 min-w-0 w-full mb-2">
                            <div className="flex items-center justify-between px-1">
                                <Label className="text-sm font-medium flex items-center gap-2">
                                    <CalendarIcon className="w-4 h-4 text-muted-foreground shrink-0"/>
                                    {t("meals.selectRange")}
                                </Label>
                                <span className="text-xs text-muted-foreground shrink-0">
                                    {t("meals.daysSelected", {count: selectedDates.length})}
                                </span>
                            </div>
                        {mode === "create" ? (
                            <Calendar
                                {...commonProps}
                                mode="range"
                                selected={selectedRange}
                                onSelect={handleRangeSelect}
                            />
                        ) : (
                            <Calendar
                                {...commonProps}
                                mode="single"
                                selected={singleDate}
                                onSelect={handleSingleSelect}
                            />
                        )}
                            {errors.dates && (
                                <p className="text-sm text-destructive font-medium mt-1 pl-1">{errors.dates.message}</p>)}
                            {errors.customName && (
                                <p className="text-sm text-destructive font-medium mt-1 pl-1">{errors.customName.message}</p>)}
                        </div>)}

                    <DialogFooter className="sm:justify-between pt-2 border-t border-border/40">
                        <Button type="button" variant="ghost" onClick={() => handleDialogOpenChange(false)}
                                disabled={isSubmitting} className="cursor-pointer">
                            {t("common.cancel")}
                        </Button>
                        <Button type="submit" className="primary-btn-text cursor-pointer"
                                disabled={isSubmitting || selectedDates.length === 0}>
                            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2"/>}
                            {mode === "create"
                                ? step === "batch"
                                    ? t("meals.planForDays", {count: selectedDates.length})
                                    : t("meals.planMeal")
                                : t("common.saveChanges")}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>);
}

export default MealPlanDialog;