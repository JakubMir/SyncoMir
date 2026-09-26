import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { shopItemService } from '../services/shopItemService';
import type {ShopItem, ShopItemRequest, TaskResponse} from "@/types";
import {isValidUuid} from "@/lib/utils.ts";
import {WORKSPACES_QUERY_KEY} from "@/hooks/use-workspaces.ts";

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
    return useMutation({
        mutationFn: (data: ShopItemRequest) => shopItemService.createItem(workspaceId, data),
    });
}

export function useUpdateShopItem(workspaceId: string) {
    return useMutation({
        mutationFn: ({ itemId, data }: { itemId: string; data: ShopItemRequest }) =>
            shopItemService.updateItem(workspaceId, itemId, data),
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
        mutationFn: (itemId: string) => shopItemService.deleteItem(workspaceId, itemId),
        onSuccess: (_, itemId) => {
            queryClient.setQueryData<TaskResponse[]>(
                shopItemKeys.list(workspaceId),
                (oldItems) => oldItems ? oldItems.filter(t => t.id !== itemId) : oldItems
            );
        },
    });
}

export function useDeleteBulkShopItem(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (itemIds: string[]) => shopItemService.deleteItemsBulk(workspaceId, itemIds),
        onSuccess: (_, itemIds) => {
            queryClient.setQueryData<TaskResponse[]>(
                shopItemKeys.list(workspaceId),
                (oldItems) => oldItems ? oldItems.filter(t => !itemIds.includes(t.id)) : oldItems
            );
        },
    });
}