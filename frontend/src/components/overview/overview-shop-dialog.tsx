import React, {useEffect, useState} from "react";
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import type {ShopItem} from "@/types";

interface OverviewShopDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: "create" | "edit";
    initialItem?: ShopItem | null;
    onSubmit: (title: string, description: string | null) => Promise<void>;
}

function OverviewShopDialog({
                                open, onOpenChange, mode, initialItem, onSubmit,
                            }: OverviewShopDialogProps) {
    const [title, setTitle] = useState("");
    const [desc, setDesc] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setTitle(initialItem?.title ?? "");
            setDesc(initialItem?.description ?? "");
        }
    }, [open, initialItem]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || isSubmitting) return;

        try {
            setIsSubmitting(true);
            await onSubmit(title.trim(), desc.trim() || null);
            onOpenChange(false);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (<Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{mode === "create" ? "Add Item" : "Edit Item"}</DialogTitle>
                    <DialogDescription>
                        {mode === "create" ? "Add an item to the shopping list." : "Update item details."}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-2">
                    <Input
                        placeholder="Item name..."
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        maxLength={50}
                        autoFocus
                    />
                    <Input
                        placeholder="Amount or note (optional)..."
                        value={desc}
                        onChange={(e) => setDesc(e.target.value)}
                        maxLength={100}
                    />
                    <DialogFooter className="pt-2">
                        <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={!title.trim() || isSubmitting}
                                className="primary-btn-text">
                            {mode === "create" ? "Add Item" : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>);
}

export default OverviewShopDialog;