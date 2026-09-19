import {useParams} from "react-router-dom";
import {Loader2} from "lucide-react";
import {Tabs, TabsContent, TabsList, TabsTrigger} from "@/components/ui/tabs";
import {PageHeader} from "@/components/layout/page-header";
import {getPageTitle} from "@/config/routes";
import {isValidUuid} from "@/lib/utils";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state";
import OverviewShoppingCard from "@/components/overview/overview-shopping-card";
import OverviewMealPlanCard from "@/components/overview/overview-meal-plan-card";
import OverviewTasksCard from "@/components/overview/overview-tasks-card";
import {useTasks} from "@/hooks/use-tasks";
import {useShopItems} from "@/hooks/use-shop-items";
import {useMealPlans} from "@/hooks/use-meals";
import {addDays, format, startOfToday} from "date-fns";

export default function WorkspaceOverviewPage() {
    const {workspaceId} = useParams<{ workspaceId: string }>();
    const safeWorkspaceId = workspaceId ?? "";
    const isValidId = isValidUuid(safeWorkspaceId);

    const {data: tasks = [], isLoading: isTasksLoading} = useTasks(safeWorkspaceId);
    const {data: shopItems = [], isLoading: isShopLoading} = useShopItems(safeWorkspaceId);

    const todayStr = format(startOfToday(), "yyyy-MM-dd");
    const tomorrowStr = format(addDays(startOfToday(), 1), "yyyy-MM-dd");
    const {data: meals = [], isLoading: isMealsLoading} = useMealPlans(safeWorkspaceId, todayStr, tomorrowStr);

    if (isTasksLoading || isShopLoading || isMealsLoading) {
        return (<div className="flex justify-center items-center min-h-[60vh]">
            <Loader2 className="w-8 h-8 animate-spin text-primary"/>
        </div>);
    }

    if (!isValidId) return <WorkspaceErrorState/>;

    const todayMeals = meals.filter((m) => m.date === todayStr);
    const tomorrowMeals = meals.filter((m) => m.date === tomorrowStr);
    const activeShopCount = shopItems.filter((i) => !i.isBought).length;
    const openTasksCount = tasks.filter((t) => !t.completed).length;

    return (<div className="max-w-6xl mx-auto space-y-4 w-full min-w-0 pb-10">
        <PageHeader title={getPageTitle()} description="Here is what needs your attention today."/>

        {/* Tabs for phones, tablets and 1024px displays (< 1280px) */}
        <div className="block xl:hidden w-full min-w-0 space-y-4">
            <Tabs defaultValue="shopping" className="w-full min-w-0">
                <TabsList variant="line" className="grid grid-cols-3 w-full border-b border-border/40 pb-0 mb-4">
                    <TabsTrigger value="shopping">
                        Shopping
                        {activeShopCount > 0 && (
                            <span className="text-[10px] px-1.5 py-0.2 bg-muted rounded-full font-medium">
                                    {activeShopCount}
                                </span>)}
                    </TabsTrigger>
                    <TabsTrigger value="meals">
                        Meals
                    </TabsTrigger>
                    <TabsTrigger value="tasks">
                        Tasks
                        {openTasksCount > 0 && (
                            <span className="text-[10px] px-1.5 py-0.2 bg-muted rounded-full font-medium">
                                    {openTasksCount}
                                </span>)}
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="shopping" className="mt-0 min-w-0">
                    <OverviewShoppingCard workspaceId={safeWorkspaceId} items={shopItems}/>
                </TabsContent>
                <TabsContent value="meals" className="mt-0 min-w-0">
                    <OverviewMealPlanCard workspaceId={safeWorkspaceId} todayMeals={todayMeals}
                                          tomorrowMeals={tomorrowMeals}/>
                </TabsContent>
                <TabsContent value="tasks" className="mt-0 min-w-0">
                    <OverviewTasksCard workspaceId={safeWorkspaceId} tasks={tasks}/>
                </TabsContent>
            </Tabs>
        </div>

        {/* 3-col grid for desktop and bigger screens (>= 1280px) */}
        <div className="hidden xl:grid xl:grid-cols-3 gap-6 items-start w-full min-w-0">
            <OverviewShoppingCard workspaceId={safeWorkspaceId} items={shopItems}/>
            <OverviewMealPlanCard workspaceId={safeWorkspaceId} todayMeals={todayMeals}
                                  tomorrowMeals={tomorrowMeals}/>
            <OverviewTasksCard workspaceId={safeWorkspaceId} tasks={tasks}/>
        </div>
    </div>);
}