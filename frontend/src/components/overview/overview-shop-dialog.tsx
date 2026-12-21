import React, { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ShopItem } from "@/types";

interface OverviewShopDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: "create" | "edit";
    initialItem?: ShopItem | null;
    onSubmit: (title: string, description: string | null) => Promise<void>;
}

interface OverviewShopFormProps {
    mode: "create" | "edit";
    initialItem?: ShopItem | null;
    onCancel: () => void;
    onSubmit: (title: string, description: string | null) => Promise<void>;
}

// Mounted fresh on each open/item change via key — avoids useEffect state sync
function OverviewShopForm({ mode, initialItem, onCancel, onSubmit }: OverviewShopFormProps) {
    const [title, setTitle] = useState(initialItem?.title ?? "");
    const [desc, setDesc] = useState(initialItem?.description ?? "");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || isSubmitting) return;

        try {
            setIsSubmitting(true);
            await onSubmit(title.trim(), desc.trim() || null);
            onCancel();
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <Input
                placeholder="Item name..."
                aria-label="Item name"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={50}
                autoFocus
            />
            <Input
                placeholder="Amount or note (optional)..."
                aria-label="Amount or note"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                maxLength={100}
            />
            <DialogFooter className="pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                    Cancel
                </Button>
                <Button
                    type="submit"
                    size="sm"
                    disabled={!title.trim() || isSubmitting}
                    className="primary-btn-text"
                >
                    {mode === "create" ? "Add Item" : "Save Changes"}
                </Button>
            </DialogFooter>
        </form>
    );
}

function OverviewShopDialog({
    open,
    onOpenChange,
    mode,
    initialItem,
    onSubmit,
}: OverviewShopDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{mode === "create" ? "Add Item" : "Edit Item"}</DialogTitle>
                    <DialogDescription>
                        {mode === "create" ? "Add an item to the shopping list." : "Update item details."}
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <OverviewShopForm
                        key={`${mode}-${initialItem?.id ?? "new"}`}
                        mode={mode}
                        initialItem={initialItem}
                        onCancel={() => onOpenChange(false)}
                        onSubmit={onSubmit}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

export default OverviewShopDialog;
