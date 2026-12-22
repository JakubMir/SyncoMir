import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { shopItemService } from '../services/shopItemService';
import type {ShopItem, ShopItemRequest} from "@/types";
import {isValidUuid, withUndo} from "@/lib/utils.ts";
import {WORKSPACES_QUERY_KEY} from "@/hooks/use-workspaces.ts";
import {toast} from "sonner";
import i18n from "@/i18n";

export const shopItemKeys = {
    list: (workspaceId: string) => ['workspace', workspaceId, 'shop-items'] as const,
};

export function useShopItems(workspaceId: string) {
    return useQuery({
        queryKey: shopItemKeys.list(workspaceId),
        queryFn: () => shopItemService.getItems(workspaceId),
        enabled: isValidUuid(workspaceId),
    });
}

export function useCreateShopItem(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: ShopItemRequest) => shopItemService.createItem(workspaceId, data),
        // Update cache immediately as fallback when SSE is disconnected (deduplicated by id)
        onSuccess: (newItem) => {
            queryClient.setQueryData<ShopItem[]>(
                shopItemKeys.list(workspaceId),
                (oldItems) => {
                    if (!oldItems) return [newItem];
                    if (oldItems.some((i) => i.id === newItem.id)) return oldItems;
                    return [...oldItems, newItem].sort((a, b) => a.position - b.position);
                }
            );
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] });
        },
    });
}

export function useUpdateShopItem(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ itemId, data }: { itemId: string; data: ShopItemRequest }) =>
            shopItemService.updateItem(workspaceId, itemId, data),
        // Update cache immediately as fallback when SSE is disconnected
        onSuccess: (updatedItem) => {
            queryClient.setQueryData<ShopItem[]>(
                shopItemKeys.list(workspaceId),
                (oldItems) => oldItems
                    ? oldItems.map((i) => (i.id === updatedItem.id ? updatedItem : i)).sort((a, b) => a.position - b.position)
                    : oldItems
            );
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] });
        },
    });
}

export function useUpdateShopItemPosition(workspaceId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ itemId, position }: { itemId: string; position: number }) =>
            shopItemService.updatePosition(workspaceId, itemId, position),

        // Optimistic update for smooth Drag & Drop
        onMutate: async ({ itemId, position }) => {
            await queryClient.cancelQueries({ queryKey: shopItemKeys.list(workspaceId) });
            const previousItems = queryClient.getQueryData<ShopItem[]>(shopItemKeys.list(workspaceId));

            if (previousItems) {
                queryClient.setQueryData<ShopItem[]>(shopItemKeys.list(workspaceId), (old) => {
                    if (!old) return old;
                    return old.map(i => i.id === itemId ? { ...i, position } : i)
                        .sort((a, b) => a.position - b.position);
                });
            }
            return { previousItems };
        },
        onError: (_err, _newVal, context) => {
            if (context?.previousItems) {
                queryClient.setQueryData(shopItemKeys.list(workspaceId), context.previousItems);
            }
        },
    });
}

export function useCompleteAllShopItems(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (isBought: boolean = true) => shopItemService.completeAll(workspaceId, isBought),
        onMutate: async (isBought) => {
            await queryClient.cancelQueries({ queryKey: shopItemKeys.list(workspaceId) });
            const previousItems = queryClient.getQueryData<ShopItem[]>(shopItemKeys.list(workspaceId));
            if (previousItems) {
                queryClient.setQueryData<ShopItem[]>(shopItemKeys.list(workspaceId), (old) =>
                    old ? old.map((item) => ({ ...item, isBought })) : []
                );
            }
            return { previousItems };
        },
        onError: (_err, _vars, context) => {
            if (context?.previousItems) {
                queryClient.setQueryData(shopItemKeys.list(workspaceId), context.previousItems);
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] });
        },
    });
}

export function useDeleteShopItem(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: withUndo<string>((itemId) => shopItemService.deleteItem(workspaceId, itemId), () => i18n.t("shopping.deletedToast")),
        onMutate: async (itemId: string) => {
            await queryClient.cancelQueries({queryKey: shopItemKeys.list(workspaceId)});
            const previousItems = queryClient.getQueryData<ShopItem[]>(shopItemKeys.list(workspaceId));

            if (previousItems) {
                queryClient.setQueryData<ShopItem[]>(shopItemKeys.list(workspaceId), previousItems.filter(i => i.id !== itemId));
            }
            return {previousItems};
        },
        onError: (err, _itemId, context) => {
            if (context?.previousItems) {
                queryClient.setQueryData(shopItemKeys.list(workspaceId), context.previousItems);
            }
            if (err.message !== "UNDO_ACTION") {
                toast.error(i18n.t("shopping.failedDelete"));
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview']});
        }
    });
}

export function useDeleteBulkShopItem(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: withUndo<string[]>((itemIds) => shopItemService.deleteItemsBulk(workspaceId, itemIds), () => i18n.t("shopping.clearedToast")),
        onMutate: async (itemIds: string[]) => {
            await queryClient.cancelQueries({queryKey: shopItemKeys.list(workspaceId)});
            const previousItems = queryClient.getQueryData<ShopItem[]>(shopItemKeys.list(workspaceId));

            if (previousItems) {
                const deletedSet = new Set(itemIds);
                queryClient.setQueryData<ShopItem[]>(shopItemKeys.list(workspaceId), previousItems.filter(i => !deletedSet.has(i.id)));
            }
            return {previousItems};
        },
        onError: (err, _itemIds, context) => {
            if (context?.previousItems) {
                queryClient.setQueryData(shopItemKeys.list(workspaceId), context.previousItems);
            }
            if (err.message !== "UNDO_ACTION") {
                toast.error(i18n.t("shopping.failedClear"));
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview']});
        }
    });
}