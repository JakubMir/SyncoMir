import type {ShopItem, ShopItemRequest} from "@/types";
import api from "@/api/api.ts";
import type {ArrayResponse} from "@/types/api/ArrayResponse.ts";
import type {ObjectResponse} from "@/types/api/ObjectResponse.ts";

export const shopItemService = {
    getItems: async (workspaceId: string): Promise<ShopItem[]> => {
        const res = await api.get<ArrayResponse<ShopItem>>(`/shop-items/${workspaceId}`);
        return res.data.data;
    },

    createItem: async (workspaceId: string, data: ShopItemRequest): Promise<ShopItem> => {
        const res = await api.post<ObjectResponse<ShopItem>>(`/shop-items/${workspaceId}/create`, data);
        return res.data.data;
    },

    updateItem: async (workspaceId: string, itemId: string, data: ShopItemRequest): Promise<ShopItem> => {
        const res = await api.patch<ObjectResponse<ShopItem>>(`/shop-items/${workspaceId}/${itemId}`, data);
        return res.data.data;
    },

    updatePosition: async (workspaceId: string, itemId: string, position: number): Promise<ShopItem> => {
        const res = await api.patch<ObjectResponse<ShopItem>>(`/shop-items/${workspaceId}/${itemId}/position`, { position });
        return res.data.data;
    },

    completeAll: async (workspaceId: string, isBought = true): Promise<void> => {
        await api.patch(`/shop-items/${workspaceId}/complete-all`, null, { params: { isBought } });
    },

    deleteItem: async (workspaceId: string, itemId: string): Promise<void> => {
        await api.delete(`/shop-items/${workspaceId}/${itemId}`);
    },

    deleteItemsBulk: async (workspaceId: string, itemIds: string[]): Promise<void> => {
        await api.delete(`/shop-items/${workspaceId}/bulk`, { data: itemIds });
    }
};