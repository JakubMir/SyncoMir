import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, ChefHat, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { PageHeader } from "@/components/layout/page-header.tsx";
import { AppIcon } from "@/components/app-icon.tsx";
import { DRAWER_ICONS } from "@/config/icons/drawer-icons.ts";
import { buildRoute, getPageTitle } from "@/config/routes.ts";
import { useGroupOverview, useWorkspaceGroup } from "@/hooks/use-groups.ts";
import { workspaceKeys } from "@/hooks/use-workspaces.ts";
import { shopItemKeys } from "@/hooks/use-shop-items.ts";
import { taskKeys } from "@/hooks/use-tasks.ts";
import { shopItemService } from "@/services/shopItemService.ts";
import { taskService } from "@/services/taskService.ts";
import { CompactShopItem } from "@/components/shop-item/shop-item.tsx";
import { CompactTaskItem } from "@/components/task/task-item.tsx";
import OverviewShopDialog from "@/components/overview/overview-shop-dialog.tsx";
import OverviewTaskDialog from "@/components/overview/overview-task-dialog.tsx";
import { GroupWorkspaceFilterBar } from "@/components/group/group-workspace-filter-bar.tsx";
import { WorkspaceBadge } from "@/components/group/workspace-badge.tsx";
import { WorkspaceTargetSelector } from "@/components/group/workspace-target-selector.tsx";
import { DegradedGroupState } from "@/components/group/degraded-group-state.tsx";
import { GroupPartialErrorBanner } from "@/components/group/group-partial-error-banner.tsx";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";
import { useHorizontalSwipe } from "@/hooks/use-horizontal-swipe.ts";
import { isValidUuid } from "@/lib/utils.ts";
import type { AggregatedItem, MealPlan, ShopItem, TaskResponse, Workspace } from "@/types";

const OVERVIEW_TABS = ["shopping", "meals", "tasks"] as const;
type OverviewTab = (typeof OVERVIEW_TABS)[number];

interface GroupShoppingCardProps {
    groupId: string;
    workspaces: Workspace[];
    items: AggregatedItem<ShopItem>[];
    showBadges: boolean;
    defaultTargetWorkspaceId: string;
}

function GroupOverviewShoppingCard({
    groupId,
    workspaces,
    items,
    showBadges,
    defaultTargetWorkspaceId,
}: GroupShoppingCardProps) {
    const { t } = useTranslation();
    const queryClient = useQueryClient();

    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
    const [selectedEntry, setSelectedEntry] = useState<AggregatedItem<ShopItem> | null>(null);
    const [targetWorkspaceId, setTargetWorkspaceId] = useState(defaultTargetWorkspaceId);

    const resolvedTargetWsId =
        (targetWorkspaceId && workspaces.some((w) => w.id === targetWorkspaceId)
            ? targetWorkspaceId
            : null) ??
        workspaces[0]?.id ??
        "";

    const activeItems = items.filter((entry) => !entry.item.isBought);
    const topItems = activeItems.slice(0, 4);

    const handleOpenCreate = () => {
        setDialogMode("create");
        setSelectedEntry(null);
        setTargetWorkspaceId(defaultTargetWorkspaceId);
        setDialogOpen(true);
    };

    const handleOpenEdit = (entry: AggregatedItem<ShopItem>) => {
        setDialogMode("edit");
        setSelectedEntry(entry);
        setTargetWorkspaceId(entry.workspace.id);
        setDialogOpen(true);
    };

    const handleSubmit = async (title: string, description: string | null) => {
        const wsId =
            dialogMode === "edit" && selectedEntry ? selectedEntry.workspace.id : resolvedTargetWsId;
        if (!wsId) return;
        try {
            if (dialogMode === "create") {
                await shopItemService.createItem(wsId, { title, description, isBought: false });
            } else if (selectedEntry) {
                await shopItemService.updateItem(wsId, selectedEntry.item.id, {
                    title,
                    description,
                    isBought: selectedEntry.item.isBought,
                });
            }
            queryClient.invalidateQueries({ queryKey: shopItemKeys.list(wsId) });
            queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(wsId) });
        } catch (error) {
            toast.error(dialogMode === "create" ? t("shopping.failedAdd") : t("shopping.failedUpdate"));
            throw error;
        }
    };

    return (
        <>
            <Card className="flex flex-col h-auto pt-0 gap-4 xl:h-[28rem] border-border/60 shadow-sm overflow-hidden transition-colors hover:border-primary/20">
                <Link
                    to={buildRoute.groupShopItems(groupId)}
                    className="group flex flex-col p-4 border-b border-border/40 hover:bg-muted/30 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-semibold">
                            <AppIcon icon={DRAWER_ICONS.SHOPPING} className="w-4 h-4 text-primary" />
                            <span>{t("overview.tabShopping")}</span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-1" />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                        {t("overview.itemsToBuy", { count: activeItems.length })}
                    </p>
                </Link>

                <CardContent className="flex-1 flex flex-col gap-3 min-h-0 p-4 py-0 overflow-hidden">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleOpenCreate}
                        disabled={workspaces.length === 0}
                        className="w-full h-8 text-xs border-dashed text-muted-foreground hover:text-foreground justify-start shrink-0 cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5 mr-1.5" /> {t("shopping.addItemPrompt")}
                    </Button>

                    <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-2">
                        {topItems.length > 0 ? (
                            <>
                                {topItems.map((entry) => (
                                    <CompactShopItem
                                        key={entry.item.id}
                                        item={entry.item}
                                        workspaceId={entry.workspace.id}
                                        onEdit={() => handleOpenEdit(entry)}
                                        workspaceBadge={
                                            showBadges ? (
                                                <WorkspaceBadge workspace={entry.workspace} />
                                            ) : undefined
                                        }
                                    />
                                ))}
                                {activeItems.length > 4 && (
                                    <Link
                                        to={buildRoute.groupShopItems(groupId)}
                                        className="block text-xs text-muted-foreground hover:text-primary hover:underline text-center pt-1"
                                    >
                                        {t("overview.moreItems", { count: activeItems.length - 4 })}
                                    </Link>
                                )}
                            </>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center space-y-2 text-muted-foreground opacity-70 py-6">
                                <AppIcon icon={DRAWER_ICONS.SHOPPING} className="w-8 h-8 opacity-40" />
                                <p className="text-xs">{t("overview.shoppingClear")}</p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            <OverviewShopDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                mode={dialogMode}
                initialItem={selectedEntry?.item}
                headerSlot={
                    dialogMode === "create" && workspaces.length > 1 ? (
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-muted-foreground">
                                {t("groups.targetWorkspaceLabel")}
                            </span>
                            <WorkspaceTargetSelector
                                workspaces={workspaces}
                                value={resolvedTargetWsId}
                                onChange={setTargetWorkspaceId}
                            />
                        </div>
                    ) : undefined
                }
                onSubmit={handleSubmit}
            />
        </>
    );
}

interface GroupMealsCardProps {
    groupId: string;
    todayMeals: AggregatedItem<MealPlan>[];
    tomorrowMeals: AggregatedItem<MealPlan>[];
    showBadges: boolean;
}

function GroupOverviewMealsCard({
    groupId,
    todayMeals,
    tomorrowMeals,
    showBadges,
}: GroupMealsCardProps) {
    const { t } = useTranslation();

    return (
        <Card className="flex flex-col h-auto pt-0 gap-4 xl:h-[28rem] border-border/60 shadow-sm overflow-hidden transition-colors hover:border-primary/20">
            <Link
                to={buildRoute.groupMeals(groupId)}
                className="group flex flex-col p-4 border-b border-border/40 hover:bg-muted/30 transition-colors cursor-pointer"
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                        <AppIcon icon={DRAWER_ICONS.FOOD} className="w-4 h-4 text-primary" />
                        <span>{t("routes.mealPlan")}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-1" />
                </div>
                <p className="text-xs text-muted-foreground mt-1">{t("overview.todayAndTomorrow")}</p>
            </Link>

            <CardContent className="flex-1 flex flex-col gap-4 min-h-0 p-4 py-0 overflow-y-auto overflow-x-hidden">
                <div className="space-y-2">
                    <h4 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t("common.today")}
                    </h4>
                    {todayMeals.length > 0 ? (
                        <div className="space-y-1.5">
                            {todayMeals.map((entry) => (
                                <div
                                    key={entry.item.id}
                                    className="flex items-center gap-2 p-2.5 rounded-lg border border-border/40 bg-card shadow-2xs"
                                >
                                    {entry.item.recipe ? (
                                        <ChefHat className="w-4 h-4 text-primary shrink-0" />
                                    ) : (
                                        <CalendarDays className="w-4 h-4 text-muted-foreground shrink-0" />
                                    )}
                                    <span className="text-sm font-medium truncate flex-1">
                                        {entry.item.recipe?.name || entry.item.customName}
                                    </span>
                                    {showBadges && <WorkspaceBadge workspace={entry.workspace} />}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="w-full h-8 text-xs border-dashed text-muted-foreground justify-start"
                        >
                            <Link to={buildRoute.groupMeals(groupId)}>
                                <Plus className="w-3.5 h-3.5 mr-1.5" /> {t("overview.planTodaysMeal")}
                            </Link>
                        </Button>
                    )}
                </div>

                <div className="space-y-2 pt-2 border-t border-border/30">
                    <h4 className="text-[0.6875rem] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t("common.tomorrow")}
                    </h4>
                    {tomorrowMeals.length > 0 ? (
                        <div className="space-y-1.5">
                            {tomorrowMeals.map((entry) => (
                                <div
                                    key={entry.item.id}
                                    className="flex items-center gap-2 p-2.5 rounded-lg border border-border/40 bg-card shadow-2xs opacity-85"
                                >
                                    {entry.item.recipe ? (
                                        <ChefHat className="w-4 h-4 text-muted-foreground shrink-0" />
                                    ) : (
                                        <CalendarDays className="w-4 h-4 text-muted-foreground shrink-0" />
                                    )}
                                    <span className="text-sm font-medium truncate flex-1">
                                        {entry.item.recipe?.name || entry.item.customName}
                                    </span>
                                    {showBadges && <WorkspaceBadge workspace={entry.workspace} />}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-muted-foreground italic px-1">
                            {t("overview.nothingPlanned")}
                        </p>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

interface GroupTasksCardProps {
    groupId: string;
    workspaces: Workspace[];
    tasks: AggregatedItem<TaskResponse>[];
    showBadges: boolean;
    defaultTargetWorkspaceId: string;
}

function GroupOverviewTasksCard({
    groupId,
    workspaces,
    tasks,
    showBadges,
    defaultTargetWorkspaceId,
}: GroupTasksCardProps) {
    const { t } = useTranslation();
    const queryClient = useQueryClient();

    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
    const [selectedEntry, setSelectedEntry] = useState<AggregatedItem<TaskResponse> | null>(null);
    const [targetWorkspaceId, setTargetWorkspaceId] = useState(defaultTargetWorkspaceId);

    const resolvedTargetWsId =
        (targetWorkspaceId && workspaces.some((w) => w.id === targetWorkspaceId)
            ? targetWorkspaceId
            : null) ??
        workspaces[0]?.id ??
        "";

    const openTasks = tasks.filter((entry) => !entry.item.completed);
    const topTasks = openTasks.slice(0, 4);

    const handleOpenCreate = () => {
        setDialogMode("create");
        setSelectedEntry(null);
        setTargetWorkspaceId(defaultTargetWorkspaceId);
        setDialogOpen(true);
    };

    const handleOpenEdit = (entry: AggregatedItem<TaskResponse>) => {
        setDialogMode("edit");
        setSelectedEntry(entry);
        setTargetWorkspaceId(entry.workspace.id);
        setDialogOpen(true);
    };

    const handleSubmit = async (payload: {
        title: string;
        description: string | null;
        dueDate: string | null;
        assigneeId: string | null;
    }) => {
        const wsId =
            dialogMode === "edit" && selectedEntry ? selectedEntry.workspace.id : resolvedTargetWsId;
        if (!wsId) return;
        try {
            if (dialogMode === "create") {
                await taskService.createTask(wsId, { ...payload, completed: false });
            } else if (selectedEntry) {
                await taskService.updateTask(wsId, selectedEntry.item.id, {
                    ...payload,
                    completed: selectedEntry.item.completed,
                });
            }
            queryClient.invalidateQueries({ queryKey: taskKeys.list(wsId) });
            queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(wsId) });
        } catch (error) {
            toast.error(dialogMode === "create" ? t("tasks.failedCreate") : t("tasks.failedUpdate"));
            throw error;
        }
    };

    return (
        <>
            <Card className="flex flex-col h-auto pt-0 gap-4 xl:h-[28rem] border-border/60 shadow-sm overflow-hidden transition-colors hover:border-primary/20">
                <Link
                    to={buildRoute.groupTasks(groupId)}
                    className="group flex flex-col p-4 border-b border-border/40 hover:bg-muted/30 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-semibold">
                            <AppIcon icon={DRAWER_ICONS.TASKS} className="w-4 h-4 text-primary" />
                            <span>{t("overview.tabTasks")}</span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-1" />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                        {t("overview.openTasks", { count: openTasks.length })}
                    </p>
                </Link>

                <CardContent className="flex-1 flex flex-col gap-3 min-h-0 p-4 py-0 overflow-hidden">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleOpenCreate}
                        disabled={workspaces.length === 0}
                        className="w-full h-8 text-xs border-dashed text-muted-foreground hover:text-foreground justify-start shrink-0 cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5 mr-1.5" /> {t("tasks.addTaskPrompt")}
                    </Button>

                    <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-2">
                        {topTasks.length > 0 ? (
                            <>
                                {topTasks.map((entry) => (
                                    <CompactTaskItem
                                        key={entry.item.id}
                                        task={entry.item}
                                        workspaceId={entry.workspace.id}
                                        onEdit={() => handleOpenEdit(entry)}
                                        workspaceBadge={
                                            showBadges ? (
                                                <WorkspaceBadge workspace={entry.workspace} />
                                            ) : undefined
                                        }
                                    />
                                ))}
                                {openTasks.length > 4 && (
                                    <Link
                                        to={buildRoute.groupTasks(groupId)}
                                        className="block text-xs text-muted-foreground hover:text-primary hover:underline text-center pt-1"
                                    >
                                        {t("overview.moreTasks", { count: openTasks.length - 4 })}
                                    </Link>
                                )}
                            </>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center space-y-2 text-muted-foreground opacity-70 py-6">
                                <AppIcon icon={DRAWER_ICONS.TASKS} className="w-8 h-8 opacity-40" />
                                <p className="text-xs">{t("overview.noPendingTasks")}</p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            <OverviewTaskDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                mode={dialogMode}
                workspaceId={
                    dialogMode === "edit" && selectedEntry ? selectedEntry.workspace.id : resolvedTargetWsId
                }
                initialTask={selectedEntry?.item}
                headerSlot={
                    dialogMode === "create" && workspaces.length > 1 ? (
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-muted-foreground">
                                {t("groups.targetWorkspaceLabel")}
                            </span>
                            <WorkspaceTargetSelector
                                workspaces={workspaces}
                                value={resolvedTargetWsId}
                                onChange={setTargetWorkspaceId}
                            />
                        </div>
                    ) : undefined
                }
                onSubmit={handleSubmit}
            />
        </>
    );
}

export default function GroupOverviewPage() {
    const { t } = useTranslation();
    const { groupId } = useParams<{ groupId: string }>();
    const safeGroupId = groupId ?? "";
    const isValidId = isValidUuid(safeGroupId);

    const { data: group, isLoading: isGroupLoading, isError: isGroupError } = useWorkspaceGroup(safeGroupId);
    const workspaces = group?.workspaces ?? [];
    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<OverviewTab>("shopping");

    const swipeHandlers = useHorizontalSwipe({
        onSwipeLeft: () => {
            const idx = OVERVIEW_TABS.indexOf(activeTab);
            if (idx < OVERVIEW_TABS.length - 1) setActiveTab(OVERVIEW_TABS[idx + 1]);
        },
        onSwipeRight: () => {
            const idx = OVERVIEW_TABS.indexOf(activeTab);
            if (idx > 0) setActiveTab(OVERVIEW_TABS[idx - 1]);
        },
    });

    const effectiveFilterId =
        selectedWorkspaceId && workspaces.some((w) => w.id === selectedWorkspaceId)
            ? selectedWorkspaceId
            : null;
    const activeWorkspaces = effectiveFilterId
        ? workspaces.filter((w) => w.id === effectiveFilterId)
        : workspaces;

    const overview = useGroupOverview(activeWorkspaces);

    if (isGroupLoading || overview.isLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]" aria-busy="true">
                <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
                <span className="sr-only">{t("overview.loadingOverview")}</span>
            </div>
        );
    }

    if (!isValidId || isGroupError || !group || overview.isError) {
        return <WorkspaceErrorState />;
    }

    const showBadges = effectiveFilterId === null && workspaces.length > 1;
    const defaultTargetWsId = effectiveFilterId ?? workspaces[0]?.id ?? "";
    const activeShopCount = overview.shopItems.filter((e) => !e.item.isBought).length;
    const openTasksCount = overview.tasks.filter((e) => !e.item.completed).length;

    return (
        <div className="flex flex-1 flex-col max-w-6xl mx-auto space-y-4 w-full min-w-0 pb-10">
            <PageHeader title={getPageTitle()} description={t("overview.attentionToday")} />

            <DegradedGroupState group={group} />

            <GroupPartialErrorBanner
                hasPartialError={overview.hasPartialError}
                onRetry={overview.refetchFailed}
            />

            {workspaces.length > 0 && (
                <>
                    <GroupWorkspaceFilterBar
                        workspaces={workspaces}
                        selectedWorkspaceId={effectiveFilterId}
                        onSelect={setSelectedWorkspaceId}
                    />

                    {/* Tabs for phones, tablets and 1024px displays (< 1280px) */}
                    <div {...swipeHandlers} className="flex flex-1 flex-col xl:hidden w-full min-w-0 space-y-4">
                        <Tabs
                            value={activeTab}
                            onValueChange={(value) => setActiveTab(value as OverviewTab)}
                            className="flex flex-1 flex-col w-full min-w-0"
                        >
                            <TabsList
                                variant="line"
                                className="grid grid-cols-3 w-full border-b border-border/40 pb-0 mb-4"
                            >
                                <TabsTrigger value="shopping" className="text-xs sm:text-sm gap-1.5 py-2.5">
                                    {t("overview.tabShopping")}
                                    {activeShopCount > 0 && (
                                        <span className="text-[0.625rem] px-1.5 py-0.5 bg-muted rounded-full font-medium">
                                            {activeShopCount}
                                        </span>
                                    )}
                                </TabsTrigger>
                                <TabsTrigger value="meals" className="text-xs sm:text-sm py-2.5">
                                    {t("overview.tabMeals")}
                                </TabsTrigger>
                                <TabsTrigger value="tasks" className="text-xs sm:text-sm gap-1.5 py-2.5">
                                    {t("overview.tabTasks")}
                                    {openTasksCount > 0 && (
                                        <span className="text-[0.625rem] px-1.5 py-0.5 bg-muted rounded-full font-medium">
                                            {openTasksCount}
                                        </span>
                                    )}
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="shopping" className="mt-0 min-w-0 outline-none">
                                <GroupOverviewShoppingCard
                                    groupId={safeGroupId}
                                    workspaces={workspaces}
                                    items={overview.shopItems}
                                    showBadges={showBadges}
                                    defaultTargetWorkspaceId={defaultTargetWsId}
                                />
                            </TabsContent>
                            <TabsContent value="meals" className="mt-0 min-w-0 outline-none">
                                <GroupOverviewMealsCard
                                    groupId={safeGroupId}
                                    todayMeals={overview.todayMeals}
                                    tomorrowMeals={overview.tomorrowMeals}
                                    showBadges={showBadges}
                                />
                            </TabsContent>
                            <TabsContent value="tasks" className="mt-0 min-w-0 outline-none">
                                <GroupOverviewTasksCard
                                    groupId={safeGroupId}
                                    workspaces={workspaces}
                                    tasks={overview.tasks}
                                    showBadges={showBadges}
                                    defaultTargetWorkspaceId={defaultTargetWsId}
                                />
                            </TabsContent>
                        </Tabs>
                    </div>

                    {/* 3-col grid for desktop (>= 1280px) */}
                    <div className="hidden xl:grid xl:grid-cols-3 gap-6 items-start w-full min-w-0">
                        <GroupOverviewShoppingCard
                            groupId={safeGroupId}
                            workspaces={workspaces}
                            items={overview.shopItems}
                            showBadges={showBadges}
                            defaultTargetWorkspaceId={defaultTargetWsId}
                        />
                        <GroupOverviewMealsCard
                            groupId={safeGroupId}
                            todayMeals={overview.todayMeals}
                            tomorrowMeals={overview.tomorrowMeals}
                            showBadges={showBadges}
                        />
                        <GroupOverviewTasksCard
                            groupId={safeGroupId}
                            workspaces={workspaces}
                            tasks={overview.tasks}
                            showBadges={showBadges}
                            defaultTargetWorkspaceId={defaultTargetWsId}
                        />
                    </div>
                </>
            )}
        </div>
    );
}
