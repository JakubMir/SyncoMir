import {Link} from "react-router-dom";
import {ArrowRight, CalendarDays, ChefHat, Plus} from "lucide-react";
import {Card, CardContent} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {AppIcon} from "@/components/app-icon";
import {DRAWER_ICONS} from "@/config/icons/drawer-icons";
import {buildRoute} from "@/config/routes";
import type {MealPlanResponse} from "@/types";
import {useTranslation} from "react-i18next";

interface OverviewMealPlanCardProps {
    workspaceId: string;
    todayMeals: MealPlanResponse[];
    tomorrowMeals: MealPlanResponse[];
}

function OverviewMealPlanCard({workspaceId, todayMeals, tomorrowMeals}: OverviewMealPlanCardProps) {
    const {t} = useTranslation();
    return (<Card
            className="flex flex-col h-auto pt-0 gap-4 xl:h-[28rem] border-border/60 shadow-sm overflow-hidden transition-colors hover:border-primary/20">
            <Link
                to={buildRoute.workspaceMeals(workspaceId)}
                className="group flex flex-col p-4 border-b border-border/40 hover:bg-muted/30 transition-colors cursor-pointer"
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                        <AppIcon icon={DRAWER_ICONS.FOOD} className="w-4 h-4 text-primary"/>
                        <span>{t("routes.mealPlan")}</span>
                    </div>
                    <ArrowRight
                        className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-1"/>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{t("overview.todayAndTomorrow")}</p>
            </Link>

            <CardContent className="flex-1 flex flex-col gap-4 min-h-0 p-4 py-0 overflow-y-auto overflow-x-hidden">
                <div className="space-y-2">
                    <h4 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">{t("common.today")}</h4>
                    {todayMeals.length > 0 ? (<div className="space-y-1.5">
                            {todayMeals.map((meal) => (<div key={meal.id}
                                                            className="flex items-center gap-2 p-2.5 rounded-lg border border-border/40 bg-card shadow-2xs">
                                    {meal.recipe ? (<ChefHat className="w-4 h-4 text-primary shrink-0"/>) : (
                                        <CalendarDays className="w-4 h-4 text-muted-foreground shrink-0"/>)}
                                    <span
                                        className="text-sm font-medium truncate">{meal.recipe?.name || meal.customName}</span>
                                </div>))}
                        </div>) : (<Button variant="outline" size="sm" asChild
                                           className="w-full h-8 text-xs border-dashed text-muted-foreground justify-start">
                            <Link to={buildRoute.workspaceMeals(workspaceId)}>
                                <Plus className="w-3.5 h-3.5 mr-1.5"/> {t("overview.planTodaysMeal")}
                            </Link>
                        </Button>)}
                </div>

                <div className="space-y-2 pt-2 border-t border-border/30">
                    <h4 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">{t("common.tomorrow")}</h4>
                    {tomorrowMeals.length > 0 ? (<div className="space-y-1.5">
                            {tomorrowMeals.map((meal) => (<div key={meal.id}
                                                               className="flex items-center gap-2 p-2.5 rounded-lg border border-border/40 bg-card shadow-2xs opacity-85">
                                    {meal.recipe ? (<ChefHat className="w-4 h-4 text-muted-foreground shrink-0"/>) : (
                                        <CalendarDays className="w-4 h-4 text-muted-foreground shrink-0"/>)}
                                    <span
                                        className="text-sm font-medium truncate">{meal.recipe?.name || meal.customName}</span>
                                </div>))}
                        </div>) : (<p className="text-xs text-muted-foreground italic px-1">{t("overview.nothingPlanned")}</p>)}
                </div>
            </CardContent>
        </Card>);
}

export default OverviewMealPlanCard;