import {useState} from "react";
import {Link} from "react-router-dom";
import {ArrowRight, Plus} from "lucide-react";
import {toast} from "sonner";
import {Card, CardContent} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {AppIcon} from "@/components/app-icon";
import {DRAWER_ICONS} from "@/config/icons/drawer-icons";
import {buildRoute} from "@/config/routes";
import OverviewShopDialog from "./overview-shop-dialog";
import {useCreateShopItem, useUpdateShopItem} from "@/hooks/use-shop-items";
import type {ShopItem as ShopItemType} from "@/types";
import {CompactShopItem} from "../shop-item/shop-item";
import {useTranslation} from "react-i18next";

interface OverviewShoppingCardProps {
    workspaceId: string;
    items: ShopItemType[];
}

function OverviewShoppingCard({workspaceId, items}: OverviewShoppingCardProps) {
    const {t} = useTranslation();
    const createMutation = useCreateShopItem(workspaceId);
    const updateMutation = useUpdateShopItem(workspaceId);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
    const [selectedItem, setSelectedItem] = useState<ShopItemType | null>(null);

    const activeItems = items.filter((i) => !i.isBought);
    const topItems = activeItems.slice(0, 4);

    const handleOpenCreate = () => {
        setDialogMode("create");
        setSelectedItem(null);
        setDialogOpen(true);
    };

    const handleOpenEdit = (item: ShopItemType) => {
        setDialogMode("edit");
        setSelectedItem(item);
        setDialogOpen(true);
    };

    const handleSubmit = async (title: string, description: string | null) => {
        try {
            if (dialogMode === "create") {
                await createMutation.mutateAsync({title, description, isBought: false});
            } else if (selectedItem) {
                await updateMutation.mutateAsync({
                    itemId: selectedItem.id,
                    data: {
                        title,
                        description,
                        isBought: selectedItem.isBought,
                    },
                });
            }
        } catch (error) {
            toast.error(dialogMode === "create" ? t("shopping.failedAdd") : t("shopping.failedUpdate"));
            throw error;
        }
    };

    return (<>
        <Card
            className="flex flex-col h-auto pt-0 gap-4 xl:h-[28rem] border-border/60 shadow-sm overflow-hidden transition-colors hover:border-primary/20">
            <Link
                to={buildRoute.workspaceShopItems(workspaceId)}
                className="group flex flex-col p-4 border-b border-border/40 hover:bg-muted/30 transition-colors cursor-pointer"
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                        <AppIcon icon={DRAWER_ICONS.SHOPPING} className="w-4 h-4 text-primary"/>
                        <span>{t("overview.tabShopping")}</span>
                    </div>
                    <ArrowRight
                        className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-transform group-hover:translate-x-1"/>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{t("overview.itemsToBuy", {count: activeItems.length})}</p>
            </Link>

            <CardContent className="flex-1 flex flex-col gap-3 min-h-0 p-4 py-0 overflow-hidden">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleOpenCreate}
                    className="w-full h-8 text-xs border-dashed text-muted-foreground hover:text-foreground justify-start shrink-0 cursor-pointer"
                >
                    <Plus className="w-3.5 h-3.5 mr-1.5"/> {t("shopping.addItemPrompt")}
                </Button>

                <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-2">
                    {topItems.length > 0 ? (<>
                        {topItems.map((item) => (<CompactShopItem
                            key={item.id}
                            item={item}
                            workspaceId={workspaceId}
                            onEdit={handleOpenEdit}
                        />))}
                        {activeItems.length > 4 && (<Link
                            to={buildRoute.workspaceShopItems(workspaceId)}
                            className="block text-xs text-muted-foreground hover:text-primary hover:underline text-center pt-1"
                        >
                            {t("overview.moreItems", {count: activeItems.length - 4})}
                        </Link>)}
                    </>) : (<div
                        className="h-full flex flex-col items-center justify-center text-center space-y-2 text-muted-foreground opacity-70 py-6">
                        <AppIcon icon={DRAWER_ICONS.SHOPPING} className="w-8 h-8 opacity-40"/>
                        <p className="text-xs">{t("overview.shoppingClear")}</p>
                    </div>)}
                </div>
            </CardContent>
        </Card>

        <OverviewShopDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            mode={dialogMode}
            initialItem={selectedItem}
            onSubmit={handleSubmit}
        />
    </>);
}

export default OverviewShoppingCard;