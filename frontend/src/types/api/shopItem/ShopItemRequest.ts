export interface ShopItemRequest {
    title: string;
    description?: string | null;
    isBought: boolean;
    position?: number | null;
}