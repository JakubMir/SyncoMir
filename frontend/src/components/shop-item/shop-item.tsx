import type { CSSProperties, ReactNode } from "react";
import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Edit2, EllipsisVertical, GripVertical, Loader2, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import InputField from "@/components/auth/input-field";
import { useDeleteShopItem, useUpdateShopItem } from "@/hooks/use-shop-items";
import { useCopyShopItemToWorkspace } from "@/hooks/use-copy-to-workspace";
import {
    CopyToWorkspaceDialog,
    CopyToWorkspaceMenuItem,
} from "@/components/workspace/copy-to-workspace-action";
import { useTheme } from "@/components/theme-context";
import { cn } from "@/lib/utils";
import { shopItemSchema, type ShopItemValues } from "@/lib/validations/shop-item-schema";
import type { ShopItem as ShopItemType } from "@/types";
import { useTranslation } from "react-i18next";

interface ShopItemInlineEditFormProps {
    item: ShopItemType;
    workspaceId: string;
    onClose: () => void;
}

// Mounted only while editing so read-only rows do not allocate react-hook-form state
function ShopItemInlineEditForm({ item, workspaceId, onClose }: ShopItemInlineEditFormProps) {
    const { t } = useTranslation();
    const updateMutation = useUpdateShopItem(workspaceId);
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<ShopItemValues>({
        resolver: zodResolver(shopItemSchema),
        values: {
            title: item.title,
            description: item.description || "",
            isBought: item.isBought,
        },
        resetOptions: { keepDirtyValues: true },
    });

    const onSave = async (values: ShopItemValues) => {
        try {
            await updateMutation.mutateAsync({
                itemId: item.id,
                data: {
                    ...values,
                    description: values.description?.trim() || null,
                },
            });
            onClose();
        } catch (error) {
            console.error("Failed to save shop item:", error);
            toast.error(t("shopping.failedUpdate"));
        }
    };

    const handleCancel = () => {
        reset();
        onClose();
    };

    return (
        <div className="bg-card w-full min-w-0 border rounded-xl p-4 shadow-sm ring-1 ring-border/50">
            <form onSubmit={handleSubmit(onSave)} className="flex flex-col gap-4">
                <div className="space-y-3">
                    <InputField
                        type="text"
                        label=""
                        registration={register("title")}
                        placeholder={t("shopping.itemTitlePlaceholder")}
                        error={errors.title}
                        minLength={1}
                        maxLength={50}
                        disabled={isSubmitting}
                        autoFocus
                    />
                    <InputField
                        label=""
                        registration={register("description")}
                        placeholder={t("shopping.descriptionPlaceholder")}
                        error={errors.description}
                        maxLength={100}
                        disabled={isSubmitting}
                    />
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2 sm:justify-end">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isSubmitting}
                        onClick={handleCancel}
                        className="h-8 text-xs mobile-outline"
                    >
                        {t("common.cancel")}
                    </Button>
                    <Button
                        type="submit"
                        disabled={isSubmitting}
                        size="sm"
                        className="h-8 text-xs primary-btn-text"
                    >
                        {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" /> : t("common.save")}
                    </Button>
                </div>
            </form>
        </div>
    );
}

interface ShopItemRowProps {
    item: ShopItemType;
    workspaceId: string;
    onEditClick: () => void;
    leading?: ReactNode;
    workspaceBadge?: ReactNode;
    containerRef?: (node: HTMLElement | null) => void;
    containerStyle?: CSSProperties;
    className?: string;
    titleClassName?: string;
    descriptionClassName?: string;
}

function ShopItemRow({
    item,
    workspaceId,
    onEditClick,
    leading,
    workspaceBadge,
    containerRef,
    containerStyle,
    className,
    titleClassName,
    descriptionClassName,
}: ShopItemRowProps) {
    const { t } = useTranslation();
    const { controlsSide, tapItemToAct } = useTheme();
    const isRightControls = controlsSide === "right";
    const [menuOpen, setMenuOpen] = useState(false);
    const [isCopyOpen, setIsCopyOpen] = useState(false);
    const updateMutation = useUpdateShopItem(workspaceId);
    const deleteMutation = useDeleteShopItem(workspaceId);
    const copyMutation = useCopyShopItemToWorkspace();
    const isRowBusy = updateMutation.isPending || deleteMutation.isPending || copyMutation.isPending;
    const canTapToOpenMenu = !item.isBought && tapItemToAct && !isRowBusy;

    const checkboxEl = (
        <Checkbox
            checked={item.isBought}
            aria-label={t("shopping.markBoughtAria", { title: item.title })}
            onCheckedChange={(checked) =>
                updateMutation.mutate({
                    itemId: item.id,
                    data: {
                        title: item.title,
                        description: item.description ?? null,
                        isBought: !!checked,
                    },
                })
            }
            disabled={isRowBusy}
            className="size-4.5 rounded-[5px]"
        />
    );

    const actionsMenuEl = !item.isBought ? (
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger
                disabled={isRowBusy}
                aria-label={t("shopping.optionsAria", { title: item.title })}
                className="flex items-center justify-center size-7 cursor-pointer hover:bg-muted/50 transition-colors rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-50 disabled:pointer-events-none"
            >
                <EllipsisVertical className="size-4" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align={isRightControls ? "start" : "end"} className="min-w-44 max-w-60">
                <DropdownMenuItem onClick={onEditClick} disabled={isRowBusy} className="cursor-pointer gap-2">
                    <Edit2 className="size-4" /> {t("common.edit")}
                </DropdownMenuItem>
                <CopyToWorkspaceMenuItem
                    currentWorkspaceId={workspaceId}
                    disabled={isRowBusy}
                    onCopyDirect={(targetWorkspace) =>
                        copyMutation.mutate({ targetWorkspace, item })
                    }
                    onOpenPicker={() => setIsCopyOpen(true)}
                />
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onClick={() => deleteMutation.mutate(item.id)}
                    disabled={isRowBusy}
                    className="cursor-pointer gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                >
                    <Trash2 className="size-4" /> {t("common.delete")}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    ) : null;

    return (
        <>
            <div
                ref={containerRef}
                style={containerStyle}
                className={cn(
                    "group flex items-start gap-2.5 sm:gap-3 w-full min-w-0 rounded-xl border transition-colors duration-200",
                    className,
                    item.isBought && "bg-muted/10 border-border/30"
                )}
            >
                {isRightControls ? (
                    actionsMenuEl && (
                        <div className="flex items-center shrink-0 self-start h-6 -ml-1">
                            {actionsMenuEl}
                        </div>
                    )
                ) : (
                    <div className="flex items-center gap-1 shrink-0 self-start h-6">
                        {leading}
                        {checkboxEl}
                    </div>
                )}

                <div
                    className={cn(
                        "flex-1 min-w-0",
                        canTapToOpenMenu && "cursor-pointer select-none"
                    )}
                    role={canTapToOpenMenu ? "button" : undefined}
                    tabIndex={canTapToOpenMenu ? 0 : undefined}
                    onClick={canTapToOpenMenu ? () => setMenuOpen(true) : undefined}
                    onKeyDown={
                        canTapToOpenMenu
                            ? (e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      setMenuOpen(true);
                                  }
                              }
                            : undefined
                    }
                >
                    <span
                        className={cn(
                            "font-medium leading-6 transition-colors block min-w-0",
                            titleClassName,
                            item.isBought ? "line-through text-muted-foreground" : "text-foreground"
                        )}
                        title={item.title}
                    >
                        {item.title}
                    </span>
                    {item.description && (
                        <p
                            className={cn(
                                "text-muted-foreground leading-snug min-w-0 mt-0.5",
                                descriptionClassName
                            )}
                            title={item.description}
                        >
                            {item.description}
                        </p>
                    )}
                    {workspaceBadge && <div className="mt-1">{workspaceBadge}</div>}
                </div>

                {isRightControls ? (
                    <div className="flex items-center gap-2 shrink-0 self-start h-6">
                        {checkboxEl}
                        {leading}
                    </div>
                ) : (
                    <div className="flex items-center shrink-0 self-start h-6">
                        {actionsMenuEl}
                    </div>
                )}
            </div>

            {!item.isBought && (
                <CopyToWorkspaceDialog
                    open={isCopyOpen}
                    onOpenChange={setIsCopyOpen}
                    currentWorkspaceId={workspaceId}
                    itemLabel={item.title}
                    isPending={copyMutation.isPending}
                    onSelectWorkspace={(targetWorkspace) =>
                        copyMutation.mutate({ targetWorkspace, item })
                    }
                />
            )}
        </>
    );
}

interface ShopItemProps {
    item: ShopItemType;
    workspaceId: string;
    workspaceBadge?: ReactNode;
}

/** Standard shopping list item with inline editing (no drag-and-drop overhead). */
export function ShopItem({ item, workspaceId, workspaceBadge }: ShopItemProps) {
    const [isEditing, setIsEditing] = useState(false);

    if (!item) return null;
    if (isEditing) {
        return <ShopItemInlineEditForm item={item} workspaceId={workspaceId} onClose={() => setIsEditing(false)} />;
    }

    return (
        <ShopItemRow
            item={item}
            workspaceId={workspaceId}
            workspaceBadge={workspaceBadge}
            onEditClick={() => setIsEditing(true)}
            className="p-3.5 sm:p-4 bg-card border-border/50 hover:border-border hover:shadow-xs"
            titleClassName="text-[0.9375rem] [overflow-wrap:anywhere]"
            descriptionClassName="text-sm [overflow-wrap:anywhere] line-clamp-2"
        />
    );
}

/** Sortable shopping list item with dnd-kit drag handle and inline editing. */
export function SortableShopItem({ item, workspaceId, workspaceBadge }: ShopItemProps) {
    const { t } = useTranslation();
    const [isEditing, setIsEditing] = useState(false);
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: item.id,
        disabled: isEditing,
    });

    if (!item) return null;
    if (isEditing) {
        return <ShopItemInlineEditForm item={item} workspaceId={workspaceId} onClose={() => setIsEditing(false)} />;
    }

    // Inline styles required for real-time dynamic transforms and dnd-kit transition logic
    const style: CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <ShopItemRow
            item={item}
            workspaceId={workspaceId}
            workspaceBadge={workspaceBadge}
            onEditClick={() => setIsEditing(true)}
            containerRef={setNodeRef}
            containerStyle={style}
            className={cn(
                "p-3.5 sm:p-4 bg-card border-border/50 hover:border-border hover:shadow-xs",
                isDragging && "opacity-50 z-50 ring-2 ring-primary/20"
            )}
            titleClassName="text-[0.9375rem] [overflow-wrap:anywhere]"
            descriptionClassName="text-sm [overflow-wrap:anywhere] line-clamp-2"
            leading={
                <button
                    {...attributes}
                    {...listeners}
                    type="button"
                    data-no-swipe=""
                    aria-label={t("shopping.reorderAria", { title: item.title })}
                    className="flex items-center justify-center h-6 w-5 rounded text-muted-foreground/60 hover:text-foreground cursor-grab active:cursor-grabbing touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <GripVertical size={16} aria-hidden="true" />
                </button>
            }
        />
    );
}

interface CompactShopItemProps {
    item: ShopItemType;
    workspaceId: string;
    onEdit: (item: ShopItemType) => void;
    workspaceBadge?: ReactNode;
}

/** Compact overview shopping card item (delegates editing to an external dialog, zero dnd/form overhead). */
export function CompactShopItem({ item, workspaceId, onEdit, workspaceBadge }: CompactShopItemProps) {
    if (!item) return null;

    return (
        <ShopItemRow
            item={item}
            workspaceId={workspaceId}
            workspaceBadge={workspaceBadge}
            onEditClick={() => onEdit(item)}
            className="p-2.5 bg-card/60 border-border/40"
            titleClassName="text-sm truncate"
            descriptionClassName="text-xs truncate"
        />
    );
}

export default ShopItem;
