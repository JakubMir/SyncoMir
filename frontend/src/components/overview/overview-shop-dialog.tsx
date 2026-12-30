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
import { useTranslation } from "react-i18next";

interface OverviewShopDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: "create" | "edit";
    initialItem?: ShopItem | null;
    headerSlot?: React.ReactNode;
    onSubmit: (title: string, description: string | null) => Promise<void>;
}

interface OverviewShopFormProps {
    mode: "create" | "edit";
    initialItem?: ShopItem | null;
    headerSlot?: React.ReactNode;
    onCancel: () => void;
    onSubmittingChange: (submitting: boolean) => void;
    onSubmit: (title: string, description: string | null) => Promise<void>;
}

// Mounted fresh on each open/item change via key — avoids useEffect state sync
function OverviewShopForm({
    mode,
    initialItem,
    headerSlot,
    onCancel,
    onSubmittingChange,
    onSubmit,
}: OverviewShopFormProps) {
    const { t } = useTranslation();
    const [title, setTitle] = useState(initialItem?.title ?? "");
    const [desc, setDesc] = useState(initialItem?.description ?? "");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || isSubmitting) return;

        try {
            setIsSubmitting(true);
            onSubmittingChange(true);
            await onSubmit(title.trim(), desc.trim() || null);
            onCancel();
        } finally {
            setIsSubmitting(false);
            onSubmittingChange(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {headerSlot}
            <Input
                placeholder={t("shopping.shortTitlePlaceholder")}
                aria-label={t("shopping.titleAria")}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={50}
                disabled={isSubmitting}
                autoFocus
            />
            <Input
                placeholder={t("shopping.amountOrNotePlaceholder")}
                aria-label={t("shopping.noteAria")}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                maxLength={100}
                disabled={isSubmitting}
            />
            <DialogFooter className="pt-2">
                <Button type="button" variant="ghost" size="sm" disabled={isSubmitting} onClick={onCancel}>
                    {t("common.cancel")}
                </Button>
                <Button
                    type="submit"
                    size="sm"
                    disabled={!title.trim() || isSubmitting}
                    className="primary-btn-text"
                >
                    {mode === "create" ? t("shopping.addItemTitle") : t("common.saveChanges")}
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
    headerSlot,
    onSubmit,
}: OverviewShopDialogProps) {
    const { t } = useTranslation();
    const [isSubmitting, setIsSubmitting] = useState(false);
    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next && isSubmitting) return;
                onOpenChange(next);
            }}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{mode === "create" ? t("shopping.addItemTitle") : t("shopping.editItemTitle")}</DialogTitle>
                    <DialogDescription>
                        {mode === "create" ? t("shopping.addItemDesc") : t("shopping.editItemDesc")}
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <OverviewShopForm
                        key={`${mode}-${initialItem?.id ?? "new"}`}
                        mode={mode}
                        initialItem={initialItem}
                        headerSlot={headerSlot}
                        onCancel={() => onOpenChange(false)}
                        onSubmittingChange={setIsSubmitting}
                        onSubmit={onSubmit}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

export default OverviewShopDialog;
