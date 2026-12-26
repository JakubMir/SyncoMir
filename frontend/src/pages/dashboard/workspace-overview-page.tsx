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
import {useWorkspaceOverview} from "@/hooks/use-workspaces";
import {useTranslation} from "react-i18next";

export default function WorkspaceOverviewPage() {
    const {t} = useTranslation();
    const {workspaceId} = useParams<{ workspaceId: string }>();
    const safeWorkspaceId = workspaceId ?? "";
    const isValidId = isValidUuid(safeWorkspaceId);

    const {data: overview, isLoading, isError} = useWorkspaceOverview(safeWorkspaceId);

    if (isLoading) {
        return (<div className="flex justify-center items-center min-h-[60vh]" aria-busy="true">
                <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true"/>
                <span className="sr-only">{t("overview.loadingOverview")}</span>
            </div>);
    }

    if (!isValidId || isError || !overview) {
        return <WorkspaceErrorState/>;
    }

    const activeShopCount = overview.shopItems.filter((i) => !i.isBought).length;
    const openTasksCount = overview.tasks.filter((t) => !t.completed).length;

    return (<div className="max-w-6xl mx-auto space-y-4 w-full min-w-0 pb-10">
            <PageHeader title={getPageTitle()} description={t("overview.attentionToday")}/>

            {/* Tabs for phones, tablets and 1024px displays (< 1280px) */}
            <div className="block xl:hidden w-full min-w-0 space-y-4">
                <Tabs defaultValue="shopping" className="w-full min-w-0">
                    <TabsList variant="line" className="grid grid-cols-3 w-full border-b border-border/40 pb-0 mb-4">
                        <TabsTrigger value="shopping" className="text-xs sm:text-sm gap-1.5 py-2.5">
                            {t("overview.tabShopping")}
                            {activeShopCount > 0 && (
                                <span className="text-[0.625rem] px-1.5 py-0.5 bg-muted rounded-full font-medium">
                                    {activeShopCount}
                                </span>)}
                        </TabsTrigger>
                        <TabsTrigger value="meals" className="text-xs sm:text-sm py-2.5">
                            {t("overview.tabMeals")}
                        </TabsTrigger>
                        <TabsTrigger value="tasks" className="text-xs sm:text-sm gap-1.5 py-2.5">
                            {t("overview.tabTasks")}
                            {openTasksCount > 0 && (
                                <span className="text-[0.625rem] px-1.5 py-0.5 bg-muted rounded-full font-medium">
                                    {openTasksCount}
                                </span>)}
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="shopping" className="mt-0 min-w-0 outline-none">
                        <OverviewShoppingCard workspaceId={safeWorkspaceId} items={overview.shopItems}/>
                    </TabsContent>
                    <TabsContent value="meals" className="mt-0 min-w-0 outline-none">
                        <OverviewMealPlanCard
                            workspaceId={safeWorkspaceId}
                            todayMeals={overview.todayMeals}
                            tomorrowMeals={overview.tomorrowMeals}
                        />
                    </TabsContent>
                    <TabsContent value="tasks" className="mt-0 min-w-0 outline-none">
                        <OverviewTasksCard workspaceId={safeWorkspaceId} tasks={overview.tasks}/>
                    </TabsContent>
                </Tabs>
            </div>

            {/* 3-col grid for desktop and bigger screens (>= 1280px) */}
            <div className="hidden xl:grid xl:grid-cols-3 gap-6 items-start w-full min-w-0">
                <OverviewShoppingCard workspaceId={safeWorkspaceId} items={overview.shopItems}/>
                <OverviewMealPlanCard
                    workspaceId={safeWorkspaceId}
                    todayMeals={overview.todayMeals}
                    tomorrowMeals={overview.tomorrowMeals}
                />
                <OverviewTasksCard workspaceId={safeWorkspaceId} tasks={overview.tasks}/>
            </div>
        </div>);
}