import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCheck, ChevronRight, Loader2, Plus } from "lucide-react";
import {
    closestCenter,
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

import { useGroupShopItems, useWorkspaceGroup } from "@/hooks/use-groups.ts";
import { shopItemKeys, useUpdateShopItemPosition } from "@/hooks/use-shop-items.ts";
import { workspaceKeys } from "@/hooks/use-workspaces.ts";
import { shopItemService } from "@/services/shopItemService.ts";
import { shopItemSchema, type ShopItemValues } from "@/lib/validations/shop-item-schema.ts";
import { Button } from "@/components/ui/button.tsx";
import InputField from "@/components/auth/input-field.tsx";
import ShopItem, { SortableShopItem } from "@/components/shop-item/shop-item.tsx";
import { GroupWorkspaceFilterBar } from "@/components/group/group-workspace-filter-bar.tsx";
import { WorkspaceBadge } from "@/components/group/workspace-badge.tsx";
import { WorkspaceTargetSelector } from "@/components/group/workspace-target-selector.tsx";
import { DegradedGroupState } from "@/components/group/degraded-group-state.tsx";
import { GroupPartialErrorBanner } from "@/components/group/group-partial-error-banner.tsx";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";
import { PageHeader } from "@/components/layout/page-header.tsx";
import { getPageTitle } from "@/config/routes.ts";
import { cn, isValidUuid, withUndo } from "@/lib/utils.ts";
import type { ShopItem as ShopItemType } from "@/types";

export default function GroupShopItemsPage() {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const { groupId } = useParams<{ groupId: string }>();
    const safeGroupId = groupId ?? "";
    const isValidId = isValidUuid(safeGroupId);

    const { data: group, isLoading: isGroupLoading, isError: isGroupError } = useWorkspaceGroup(safeGroupId);
    const workspaces = group?.workspaces ?? [];

    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
    const [targetWorkspaceId, setTargetWorkspaceId] = useState<string>("");
    const [isCreating, setIsCreating] = useState(false);
    const [showCompleted, setShowCompleted] = useState(false);
    const [isBulkPending, setIsBulkPending] = useState(false);

    const effectiveFilterId =
        selectedWorkspaceId && workspaces.some((w) => w.id === selectedWorkspaceId)
            ? selectedWorkspaceId
            : null;
    const activeWorkspaces = effectiveFilterId
        ? workspaces.filter((w) => w.id === effectiveFilterId)
        : workspaces;
    const resolvedTargetWsId =
        (targetWorkspaceId && workspaces.some((w) => w.id === targetWorkspaceId)
            ? targetWorkspaceId
            : null) ??
        effectiveFilterId ??
        workspaces[0]?.id ??
        "";

    const {
        items,
        isLoading: isItemsLoading,
        isError: isItemsError,
        hasPartialError,
        refetchFailed,
    } = useGroupShopItems(activeWorkspaces);
    const updatePositionMutation = useUpdateShopItemPosition(effectiveFilterId ?? "");

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<ShopItemValues>({
        resolver: zodResolver(shopItemSchema),
        defaultValues: { title: "", description: "", isBought: false },
    });

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    if (isGroupLoading || isItemsLoading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
        );
    }

    if (!isValidId || isGroupError || !group || isItemsError) {
        return <WorkspaceErrorState />;
    }

    const activeEntries = items.filter((e) => !e.item.isBought);
    const boughtEntries = items
        .filter((e) => e.item.isBought)
        .sort((a, b) => new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime());

    const showBadges = effectiveFilterId === null && workspaces.length > 1;
    const isDndEnabled = effectiveFilterId !== null;

    const handleSelectFilter = (wsId: string | null) => {
        setSelectedWorkspaceId(wsId);
        if (wsId) {
            setTargetWorkspaceId(wsId);
        }
    };

    const collapseForm = () => {
        reset();
        setIsCreating(false);
    };

    const onSubmit = async (values: ShopItemValues) => {
        if (!resolvedTargetWsId) return;
        const payload = { ...values, description: values.description?.trim() || null };
        try {
            await shopItemService.createItem(resolvedTargetWsId, payload);
            queryClient.invalidateQueries({ queryKey: shopItemKeys.list(resolvedTargetWsId) });
            queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(resolvedTargetWsId) });

            if (!values.description) {
                reset({ title: "", description: "", isBought: false });
            } else {
                collapseForm();
            }
        } catch {
            toast.error(t("shopping.failedAdd"));
        }
    };

    const handleCompleteAll = async () => {
        const wsIds = [...new Set(activeEntries.map((e) => e.workspace.id))];
        if (wsIds.length === 0) return;
        try {
            setIsBulkPending(true);
            const results = await Promise.allSettled(
                wsIds.map((wsId) => shopItemService.completeAll(wsId, true))
            );
            let anyFailed = false;
            results.forEach((result, idx) => {
                const wsId = wsIds[idx];
                if (result.status === "fulfilled") {
                    queryClient.invalidateQueries({ queryKey: shopItemKeys.list(wsId) });
                    queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(wsId) });
                } else {
                    anyFailed = true;
                }
            });
            if (anyFailed) {
                toast.error(t("shopping.failedUpdate"));
            }
        } finally {
            setIsBulkPending(false);
        }
    };

    const clearCompleted = async () => {
        if (isBulkPending) return;
        const byWs = new Map<string, string[]>();
        for (const entry of boughtEntries) {
            const list = byWs.get(entry.workspace.id);
            if (list) list.push(entry.item.id);
            else byWs.set(entry.workspace.id, [entry.item.id]);
        }
        if (byWs.size === 0) return;

        setIsBulkPending(true);
        const entries = Array.from(byWs.entries());
        const snapshots = new Map<string, ShopItemType[] | undefined>();

        try {
            await Promise.all(
                entries.map(([wsId]) => queryClient.cancelQueries({ queryKey: shopItemKeys.list(wsId) }))
            );
            entries.forEach(([wsId, ids]) => {
                const prev = queryClient.getQueryData<ShopItemType[]>(shopItemKeys.list(wsId));
                snapshots.set(wsId, prev);
                if (prev) {
                    const deletedSet = new Set(ids);
                    queryClient.setQueryData<ShopItemType[]>(
                        shopItemKeys.list(wsId),
                        prev.filter((i) => !deletedSet.has(i.id))
                    );
                }
            });

            await withUndo(
                async () => {
                    const results = await Promise.allSettled(
                        entries.map(([wsId, ids]) => shopItemService.deleteItemsBulk(wsId, ids))
                    );
                    let anyFailed = false;
                    results.forEach((result, idx) => {
                        const [wsId] = entries[idx];
                        if (result.status === "fulfilled") {
                            queryClient.invalidateQueries({ queryKey: shopItemKeys.list(wsId) });
                            queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(wsId) });
                        } else {
                            anyFailed = true;
                            const prev = snapshots.get(wsId);
                            if (prev) {
                                queryClient.setQueryData(shopItemKeys.list(wsId), prev);
                            }
                        }
                    });
                    if (anyFailed) {
                        toast.error(t("shopping.failedClear"));
                    }
                },
                () => t("shopping.clearedToast")
            )(undefined);
        } catch (err) {
            entries.forEach(([wsId]) => {
                const prev = snapshots.get(wsId);
                if (prev) {
                    queryClient.setQueryData(shopItemKeys.list(wsId), prev);
                }
            });
            if (!(err instanceof Error) || err.message !== "UNDO_ACTION") {
                toast.error(t("shopping.failedClear"));
            }
        } finally {
            setIsBulkPending(false);
        }
    };

    const handleDragEnd = (event: DragEndEvent) => {
        if (!effectiveFilterId) return;
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const oldIndex = activeEntries.findIndex((e) => e.item.id === active.id);
        const newIndex = activeEntries.findIndex((e) => e.item.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;

        const reordered = arrayMove(activeEntries, oldIndex, newIndex);
        const prevItem = reordered[newIndex - 1]?.item;
        const nextItem = reordered[newIndex + 1]?.item;

        let newPosition: number;
        if (!prevItem) {
            newPosition = nextItem.position > 1 ? nextItem.position / 2 : nextItem.position - 65536.0;
        } else if (!nextItem) {
            newPosition = prevItem.position + 65536.0;
        } else {
            newPosition = (prevItem.position + nextItem.position) / 2;
        }

        updatePositionMutation.mutate({ itemId: active.id.toString(), position: newPosition });
    };

    const headerAction =
        activeEntries.length > 0 ? (
            <Button
                variant="outline"
                size="sm"
                onClick={() => void handleCompleteAll()}
                disabled={isBulkPending}
                className="text-xs gap-1.5 h-8 border-border/60 text-muted-foreground hover:text-foreground cursor-pointer"
            >
                <CheckCheck className="size-4 text-primary" />
                {t("shopping.markAllBought")}
            </Button>
        ) : undefined;

    return (
        <div className="max-w-3xl mx-auto space-y-4 w-full">
            <PageHeader
                title={getPageTitle()}
                description={t("shopping.counts", {
                    active: activeEntries.length,
                    bought: boughtEntries.length,
                })}
                action={headerAction}
            />

            <DegradedGroupState group={group} />

            <GroupPartialErrorBanner
                hasPartialError={hasPartialError}
                onRetry={refetchFailed}
            />

            {workspaces.length > 0 && (
                <>
                    <GroupWorkspaceFilterBar
                        workspaces={workspaces}
                        selectedWorkspaceId={effectiveFilterId}
                        onSelect={handleSelectFilter}
                    />

                    <div className="bg-card border rounded-xl shadow-sm overflow-hidden transition-colors duration-200">
                        {!isCreating ? (
                            <Button
                                type="button"
                                onClick={() => setIsCreating(true)}
                                className="w-full bg-transparent flex items-center justify-start gap-2 px-4 py-3.5 text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors cursor-pointer"
                            >
                                <Plus className="w-4 h-4" /> {t("shopping.addItemPrompt")}
                            </Button>
                        ) : (
                            <form
                                onSubmit={handleSubmit(onSubmit)}
                                className="p-4 flex flex-col gap-4 bg-muted/10"
                            >
                                <div className="space-y-3">
                                    <InputField
                                        id="group-shop-title"
                                        type="text"
                                        label=""
                                        placeholder={t("shopping.itemTitlePlaceholder")}
                                        registration={register("title")}
                                        error={errors.title}
                                        minLength={1}
                                        maxLength={50}
                                        autoFocus
                                        className="font-medium border-none shadow-none bg-transparent! focus-visible:ring-0 px-0 text-base h-auto"
                                    />
                                    <InputField
                                        id="group-shop-desc"
                                        type="text"
                                        label=""
                                        placeholder={t("shopping.notePlaceholder")}
                                        registration={register("description")}
                                        error={errors.description}
                                        maxLength={100}
                                        className="text-sm text-muted-foreground border-none shadow-none bg-transparent! focus-visible:ring-0 px-0 h-auto"
                                    />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/40">
                                    <WorkspaceTargetSelector
                                        workspaces={workspaces}
                                        value={resolvedTargetWsId}
                                        onChange={setTargetWorkspaceId}
                                    />

                                    <div className="flex items-center gap-2 ml-auto">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={collapseForm}
                                        >
                                            {t("common.cancel")}
                                        </Button>
                                        <Button
                                            type="submit"
                                            size="sm"
                                            disabled={isSubmitting}
                                            className="primary-btn-text"
                                        >
                                            {isSubmitting ? t("common.adding") : t("shopping.addItemButton")}
                                        </Button>
                                    </div>
                                </div>
                            </form>
                        )}
                    </div>

                    <div className="space-y-2">
                        {activeEntries.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground text-sm border border-dashed rounded-xl">
                                {t("shopping.emptyState")}
                            </div>
                        ) : isDndEnabled ? (
                            <DndContext
                                sensors={sensors}
                                collisionDetection={closestCenter}
                                onDragEnd={handleDragEnd}
                                modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                            >
                                <SortableContext
                                    items={activeEntries.map((e) => e.item.id)}
                                    strategy={verticalListSortingStrategy}
                                >
                                    {activeEntries.map((entry) => (
                                        <SortableShopItem
                                            key={entry.item.id}
                                            item={entry.item}
                                            workspaceId={entry.workspace.id}
                                        />
                                    ))}
                                </SortableContext>
                            </DndContext>
                        ) : (
                            activeEntries.map((entry) => (
                                <ShopItem
                                    key={entry.item.id}
                                    item={entry.item}
                                    workspaceId={entry.workspace.id}
                                    workspaceBadge={
                                        showBadges ? <WorkspaceBadge workspace={entry.workspace} /> : undefined
                                    }
                                />
                            ))
                        )}
                    </div>

                    {boughtEntries.length > 0 && (
                        <div className="pt-4">
                            <div className="flex items-center justify-between mb-3">
                                <button
                                    type="button"
                                    onClick={() => setShowCompleted(!showCompleted)}
                                    className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                >
                                    <ChevronRight
                                        className={cn(
                                            "w-4 h-4 transition-transform duration-200",
                                            showCompleted && "rotate-90"
                                        )}
                                    />
                                    {t("shopping.purchased")} ({boughtEntries.length})
                                </button>
                                {showCompleted && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => void clearCompleted()}
                                        disabled={isBulkPending}
                                        className="text-xs text-muted-foreground hover:text-destructive h-7 cursor-pointer"
                                    >
                                        {t("common.clearAll")}
                                    </Button>
                                )}
                            </div>

                            {showCompleted && (
                                <div className="space-y-2 opacity-75">
                                    {boughtEntries.map((entry) => (
                                        <ShopItem
                                            key={entry.item.id}
                                            item={entry.item}
                                            workspaceId={entry.workspace.id}
                                            workspaceBadge={
                                                showBadges ? (
                                                    <WorkspaceBadge workspace={entry.workspace} />
                                                ) : undefined
                                            }
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
