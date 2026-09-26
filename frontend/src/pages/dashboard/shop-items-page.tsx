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
import ShopItem from "@/components/shop-item/shop-item";
import {cn, isValidUuid} from "@/lib/utils";
import WorkspaceErrorState from "@/components/workspace/workspace-error-state.tsx";
import {getPageTitle} from "@/config/routes.ts";
import {PageHeader} from "@/components/layout/page-header.tsx";


export default function ShopItemsPage() {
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

    const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, {coordinateGetter: sortableKeyboardCoordinates}));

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
        await createMutation.mutateAsync(payload);

        if (!values.description) {
            reset({title: "", description: "", isBought: false});
        } else {
            collapseForm();
        }
    };

    const clearCompleted = async () => {
        const itemIds = boughtItems.map((i: any) => i.id);
        if (itemIds.length === 0) return;
        await deleteBulkMutation.mutateAsync(itemIds);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const {active, over} = event;
        if (!over || active.id === over.id) return;

        const oldIndex = activeItems.findIndex((i: any) => i.id === active.id);
        const newIndex = activeItems.findIndex((i: any) => i.id === over.id);

        const reorderedItems = arrayMove(activeItems, oldIndex, newIndex);
        const prevItem = reorderedItems[newIndex - 1];
        const nextItem = reorderedItems[newIndex + 1];

        let newPosition: number;
        if (!prevItem) newPosition = nextItem.position / 2; else if (!nextItem) newPosition = prevItem.position + 65536.0; else newPosition = (prevItem.position + nextItem.position) / 2;

        updatePositionMutation.mutate({itemId: active.id.toString(), position: newPosition});
    };

    const activeItems = items.filter((i: any) => !i.isBought).sort((a: any, b: any) => a.position - b.position);
    const boughtItems = items.filter((i: any) => i.isBought).sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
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
            Mark all as bought
        </Button>
    ) : undefined;

    return (<div className="max-w-3xl mx-auto space-y-4 w-full">
        <PageHeader
            title={getPageTitle()}
            description={
                <>{activeItems.length} to buy &middot; {boughtItems.length} bought</>
            }
            action={headerAction}
        />

        <div className="bg-card border rounded-xl shadow-sm overflow-hidden transition-all duration-200">
            {!isCreating ? (<Button
                type="button"
                onClick={() => setIsCreating(true)}
                className="w-full bg-transparent flex items-center justify-start gap-2 px-4 py-3.5 text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
            >
                <Plus className="w-4 h-4"/> Add an item...
            </Button>) : (<form onSubmit={handleSubmit(onSubmit)} className="p-4 flex flex-col gap-4 bg-muted/10">
                <div className="space-y-3">
                    <InputField
                        id="title"
                        type="text"
                        label=""
                        placeholder="Item name... (Press Enter to add)"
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
                        placeholder="Add note (optional)..."
                        error={errors.description}
                        maxLength={100}
                        className="bg-background"
                    />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50 grid grid-cols-2 sm:flex sm:flex-row">
                    <Button type="button" variant="ghost" size="sm" onClick={collapseForm}
                            className="h-8 text-xs w-full sm:w-auto mobile-outline">
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isPending} size="sm"
                            className="h-8 px-4 text-xs primary-btn-text w-full sm:w-auto">
                        {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin mr-2"/>}
                        Add item
                    </Button>
                </div>
            </form>)}
        </div>

        {isError && (
            <div className="p-3 bg-destructive/10 text-destructive rounded-lg border border-destructive/20 text-sm">
                Failed to load items.
            </div>)}

        {/* DRAGGABLE ITEMS */}
        {activeItems.length > 0 && (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}
                        modifiers={[restrictToVerticalAxis, restrictToParentElement]}>
                <SortableContext items={activeItems.map((i: any) => i.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-2">
                        {activeItems.map((item: any) => (
                            <ShopItem key={item.id} item={item} workspaceId={safeWorkspaceId}
                                      isDraggable={activeItems.length > 1}/>))}
                    </div>
                </SortableContext>
            </DndContext>)}

        {/* BOUGHT ITEMS WITH BULK DELETE */}
        {boughtItems.length > 0 && (<div className="pt-6">
            <div className="h-7 flex items-center justify-between mb-3 px-1">
                <button onClick={() => setShowCompleted(!showCompleted)}
                        className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                    <ChevronRight
                        className={cn("w-4 h-4 transition-transform duration-200", showCompleted && "rotate-90")}/>
                    Purchased <span
                    className="bg-muted px-2 py-0.5 rounded-full text-xs">{boughtItems.length}</span>
                </button>
                {showCompleted && (<Button
                    variant="ghost"
                    size="sm"
                    onClick={clearCompleted}
                    disabled={deleteBulkMutation.isPending}
                    className="text-xs text-muted-foreground hover:text-destructive h-7"
                >
                    {deleteBulkMutation.isPending ? (<Loader2 className="w-3.5 h-3.5 animate-spin"/>) : ("Clear all")}
                </Button>)}
            </div>
            {showCompleted && (<div className="space-y-2 opacity-70">
                {boughtItems.map((item: any) => (<ShopItem key={item.id} item={item} workspaceId={safeWorkspaceId}
                                                           isDraggable={false}/>))}
            </div>)}
        </div>)}
    </div>);
}