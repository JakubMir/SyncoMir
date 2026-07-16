export interface ShopItem {
    id: string;
    title: string;
    description?: string;
    isBought: boolean;
    position: number;
    createdAt: string;
}