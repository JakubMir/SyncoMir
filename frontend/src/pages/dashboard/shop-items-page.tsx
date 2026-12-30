import {useState} from "react";
import {useParams} from "react-router-dom";
import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {CheckCheck, ChevronRight, Loader2, Plus} from "lucide-react";
import {
    closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors
} from '@dnd-kit/core';
import {arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy} from '@dnd-kit/sortable';
import {restrictToParentElement, restrictToVerticalAxis} from '@dnd-kit/modifiers';

import {
    useCompleteAllShopItems,
    useCreateShopItem, useDeleteBulkShopItem, useShopItems, useUpdateShopItemPosition
} from "@/hooks/use-shop-items";
import {shopItemSchema, type ShopItemValues} from "@/lib/validations/shop-item-schema";
import {Button} from "@/components/ui/button";
import InputField from "@/components/auth/input-field";
import ShopItem, {SortableShopItem} from "@/components/shop-item/shop-item";
import {cn, isValidUuid} from "@/lib/utils";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";
import {getPageTitle} from "@/config/routes.ts";
import {PageHeader} from "@/components/layout/page-header.tsx";
import {toast} from "sonner";
import {useTranslation} from "react-i18next";


export default function ShopItemsPage() {
    const {t} = useTranslation();
    const {workspaceId} = useParams<{ workspaceId: string }>();
    const safeWorkspaceId = workspaceId ?? "";
    const isValidId = isValidUuid(safeWorkspaceId);

    const {data: itemsResponse, isLoading: isItemsLoading, isError} = useShopItems(safeWorkspaceId);
    const createMutation = useCreateShopItem(safeWorkspaceId);
    const updatePositionMutation = useUpdateShopItemPosition(safeWorkspaceId);
    const deleteBulkMutation = useDeleteBulkShopItem(safeWorkspaceId);
    const completeAllMutation = useCompleteAllShopItems(safeWorkspaceId);

    const [isCreating, setIsCreating] = useState(false);
    const [showCompleted, setShowCompleted] = useState(false);

    const {register, handleSubmit, reset, formState: {errors, isSubmitting}} = useForm<ShopItemValues>({
        resolver: zodResolver(shopItemSchema), defaultValues: {title: "", description: "", isBought: false},
    });

    const items = itemsResponse ?? [];

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {coordinateGetter: sortableKeyboardCoordinates})
    );

    if (isItemsLoading) {
        return (<div className="flex justify-center items-center min-h-[60vh]">
            <Loader2 className="w-6 h-6 animate-spin text-primary"/>
        </div>);
    }

    if (!isValidId || isError) {
        return <WorkspaceErrorState />;
    }

    const collapseForm = () => {
        reset();
        setIsCreating(false);
    };

    const onSubmit = async (values: ShopItemValues) => {
        const payload = {
            ...values, description: values.description?.trim() || null
        };
        try {
            await createMutation.mutateAsync(payload);

            if (!values.description) {
                reset({title: "", description: "", isBought: false});
            } else {
                collapseForm();
            }
        } catch {
            toast.error(t("shopping.failedAdd"));
        }
    };

    const clearCompleted = () => {
        const itemIds = boughtItems.map((i) => i.id);
        if (itemIds.length === 0) return;
        // Use mutate() so clicking Undo does not emit an unhandled promise rejection
        deleteBulkMutation.mutate(itemIds);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const {active, over} = event;
        if (!over || active.id === over.id) return;

        const oldIndex = activeItems.findIndex((i) => i.id === active.id);
        const newIndex = activeItems.findIndex((i) => i.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;

        const reorderedItems = arrayMove(activeItems, oldIndex, newIndex);
        const prevItem = reorderedItems[newIndex - 1];
        const nextItem = reorderedItems[newIndex + 1];

        let newPosition: number;
        if (!prevItem) {
            // Avoid position collision when nextItem.position is <= 0 or underflows toward 0
            newPosition = nextItem.position > 1 ? nextItem.position / 2 : nextItem.position - 65536.0;
        } else if (!nextItem) {
            newPosition = prevItem.position + 65536.0;
        } else {
            newPosition = (prevItem.position + nextItem.position) / 2;
        }

        updatePositionMutation.mutate({itemId: active.id.toString(), position: newPosition});
    };

    const activeItems = items.filter((i) => !i.isBought).sort((a, b) => a.position - b.position);
    const boughtItems = items.filter((i) => i.isBought).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const isPending = isSubmitting || createMutation.isPending;

    const headerAction = activeItems.length > 0 ? (
        <Button
            variant="outline"
            size="sm"
            onClick={() => completeAllMutation.mutate(true)}
            disabled={completeAllMutation.isPending}
            className="text-xs gap-1.5 h-8 border-border/60 text-muted-foreground hover:text-foreground cursor-pointer"
        >
            <CheckCheck className="size-4 text-primary" />
            {t("shopping.markAllBought")}
        </Button>
    ) : undefined;

    return (<div className="max-w-3xl mx-auto space-y-4 w-full">
        <PageHeader
            title={getPageTitle()}
            description={t("shopping.counts", {active: activeItems.length, bought: boughtItems.length})}
            action={headerAction}
        />

        <div className="bg-card border rounded-xl shadow-sm overflow-hidden transition-colors duration-200">
            {!isCreating ? (<Button
                type="button"
                onClick={() => setIsCreating(true)}
                className="w-full bg-transparent flex items-center justify-start gap-2 px-4 py-3.5 text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
            >
                <Plus className="w-4 h-4"/> {t("shopping.addItemPrompt")}
            </Button>) : (<form onSubmit={handleSubmit(onSubmit)} className="p-4 flex flex-col gap-4 bg-muted/10">
                <div className="space-y-3">
                    <InputField
                        id="title"
                        type="text"
                        label=""
                        placeholder={t("shopping.titlePlaceholder")}
                        registration={register("title")}
                        error={errors.title}
                        minLength={1}
                        maxLength={50}
                        autoFocus
                        className="bg-background"
                    />
                    <InputField
                        label=""
                        registration={register("description")}
                        placeholder={t("shopping.notePlaceholder")}
                        error={errors.description}
                        maxLength={100}
                        className="bg-background"
                    />
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-row sm:items-center sm:justify-end gap-2 pt-2 border-t border-border/50">
                    <Button type="button" variant="ghost" size="sm" onClick={collapseForm}
                            className="h-8 text-xs w-full sm:w-auto mobile-outline">
                        {t("common.cancel")}
                    </Button>
                    <Button type="submit" disabled={isPending} size="sm"
                            className="h-8 px-4 text-xs primary-btn-text w-full sm:w-auto">
                        {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin mr-2"/>}
                        {t("shopping.addItemButton")}
                    </Button>
                </div>
            </form>)}
        </div>

        {/* DRAGGABLE ITEMS */}
        {activeItems.length > 0 && (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}
                        modifiers={[restrictToVerticalAxis, restrictToParentElement]}>
                <SortableContext items={activeItems.map((i) => i.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-2">
                        {activeItems.map((item) =>
                            activeItems.length > 1 ? (
                                <SortableShopItem key={item.id} item={item} workspaceId={safeWorkspaceId}/>
                            ) : (
                                <ShopItem key={item.id} item={item} workspaceId={safeWorkspaceId}/>
                            )
                        )}
                    </div>
                </SortableContext>
            </DndContext>)}

        {/* BOUGHT ITEMS WITH BULK DELETE */}
        {boughtItems.length > 0 && (<div className="pt-6">
            <div className="h-7 flex items-center justify-between mb-3 px-1">
                <button type="button" onClick={() => setShowCompleted(!showCompleted)}
                        className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                    <ChevronRight
                        className={cn("w-4 h-4 transition-transform duration-200", showCompleted && "rotate-90")}/>
                    {t("shopping.purchased")} <span
                    className="bg-muted px-2 py-0.5 rounded-full text-xs tabular-nums">{boughtItems.length}</span>
                </button>
                {showCompleted && (<Button
                    variant="ghost"
                    size="sm"
                    onClick={clearCompleted}
                    disabled={deleteBulkMutation.isPending}
                    className="text-xs text-muted-foreground hover:text-destructive h-7"
                >
                    {deleteBulkMutation.isPending ? (<Loader2 className="w-3.5 h-3.5 animate-spin"/>) : t("common.clearAll")}
                </Button>)}
            </div>
            {showCompleted && (<div className="space-y-2 opacity-70">
                {boughtItems.map((item) => (<ShopItem key={item.id} item={item} workspaceId={safeWorkspaceId}/>))}
            </div>)}
        </div>)}
    </div>);
}