import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {Edit2, EllipsisVertical, GripVertical, Loader2, Trash2} from 'lucide-react';
import { Checkbox } from "@/components/ui/checkbox";
import { useDeleteShopItem, useUpdateShopItem } from "@/hooks/use-shop-items";
import { cn } from "@/lib/utils";
import type { ShopItem as ShopItemType } from "@/types";
import {useState} from "react";
import {shopItemSchema, type ShopItemValues} from "@/lib/validations/shop-item-schema.ts";
import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import InputField from "@/components/auth/input-field.tsx";
import {Button} from "@/components/ui/button.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem, DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu.tsx";

interface ShopItemProps {
    item: ShopItemType;
    workspaceId: string;
    isDraggable?: boolean;
}

function ShopItem({ item, workspaceId, isDraggable = true }: ShopItemProps) {
    const updateMutation = useUpdateShopItem(workspaceId);
    const deleteMutation = useDeleteShopItem(workspaceId);

    const [isEditing, setIsEditing] = useState(false);

    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ShopItemValues>({
        resolver: zodResolver(shopItemSchema), values: {
            title: item.title,
            description: item.description || "",
            isBought: item.isBought,
        },
    });

    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: item.id,
        disabled: !isDraggable || isEditing
    });

    // Inline styles required for real-time dynamic transforms and dnd-kit transition logic
    const style = {
        transform: CSS.Transform.toString(transform),
        transition
    };

    const onSave = async (values: ShopItemValues) => {
        try {
            await updateMutation.mutateAsync({
                itemId: item.id,
                data: {
                    ...values,
                    description: values.description?.trim() || null
                }
            });

            setIsEditing(false);
        } catch (error) {
            console.error("Failed to save shop item:", error);
        }
    };

    const handleCancel = () => {
        reset();
        setIsEditing(false);
    };

    if(!item) return null; // If someone deletes item when current user is in edit mode

    // EDIT MODE
    if (isEditing) {
        return (<div className="bg-card border rounded-xl p-4 shadow-sm ring-1 ring-border/50">
            <form onSubmit={handleSubmit(onSave)} className="flex flex-col gap-4">
                <div className="space-y-3">
                    <InputField
                        type="text"
                        label=""
                        registration={register("title")}
                        placeholder="Item title..."
                        error={errors.title}
                        minLength={1}
                        maxLength={50}
                        autoFocus
                    />
                    <InputField
                        label=""
                        registration={register("description")}
                        placeholder="Add description..."
                        error={errors.description}
                        maxLength={100}
                    />
                </div>

                <div className="flex gap-2 justify-end">
                    <Button type="button" variant="ghost" size="sm" onClick={handleCancel}
                            className="h-8 text-xs">Cancel</Button>
                    <Button type="submit" disabled={isSubmitting} size="sm"
                            className="h-8 text-xs primary-btn-text">{isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" /> : "Save"}</Button>
                </div>
            </form>
        </div>);
    }

    // READ MODE
    return (
        <div
            ref={isDraggable ? setNodeRef : undefined}
            style={isDraggable ? style : undefined}
            className={cn(
                "group flex items-start gap-3 p-4 rounded-xl border transition-all duration-200",
                item.isBought ? "bg-muted/10 border-border/30" : "bg-card border-border/50 hover:border-border hover:shadow-sm",
                isDragging && "opacity-50 z-50 ring-2 ring-primary/20"
            )}
        >
            {isDraggable ? (
                <button {...attributes} {...listeners} className="mt-0.5 text-muted-foreground hover:text-foreground cursor-grab focus:outline-none">
                    <GripVertical size={18} />
                </button>
            ) : null}

            <Checkbox
                checked={item.isBought}
                onCheckedChange={(checked) => updateMutation.mutate({ itemId: item.id, data: { ...item, isBought: !!checked } })}
                disabled={updateMutation.isPending}
                className="mt-0.5 w-5 h-5 rounded-[6px]"
            />

            <div className="flex-1 min-w-0">
                <span className={cn("text-[15px] font-medium leading-snug transition-colors  break-all", item.isBought ? 'line-through text-muted-foreground' : 'text-foreground')}>
                    {item.title}
                </span>
                {item.description && (
                    <p className="mt-1 text-sm text-muted-foreground line-clamp-2 leading-relaxed break-all">{item.description}</p>
                )}
            </div>

            <div className="flex items-center gap-2">
                {!item.isBought && (
                    <DropdownMenu>
                        <DropdownMenuTrigger className="flex items-center justify-center h-8 w-8 cursor-pointer hover:bg-muted/50 transition-colors rounded-lg">
                            <EllipsisVertical className="h-5 w-5" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onClick={() => setIsEditing(true)} className="cursor-pointer gap-2">
                                <Edit2 className="w-4 h-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={() => deleteMutation.mutate(item.id)}
                                disabled={deleteMutation.isPending}
                                className="cursor-pointer gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                            >
                                <Trash2 className="w-4 h-4" /> Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
        </div>
    );
}

export default ShopItem;