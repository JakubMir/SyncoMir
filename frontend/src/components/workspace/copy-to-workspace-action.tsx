import { Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { useWorkspaces } from "@/hooks/use-workspaces";
import { WORKSPACE_COLORS, type WorkspaceColorKey } from "@/config/icons/workspace-icons";
import type { Workspace } from "@/types";

const DEFAULT_COLOR = Object.values(WORKSPACE_COLORS)[0];

interface CopyToWorkspaceMenuItemProps {
    currentWorkspaceId: string;
    disabled?: boolean;
    onCopyDirect: (targetWorkspace: Workspace) => void;
    onOpenPicker: () => void;
}

/**
 * Renders a "Copy to …" item inside a DropdownMenu.
 * - Hidden when the user belongs to only 1 workspace.
 * - 1-click direct copy when exactly 1 other workspace exists.
 * - Opens CopyToWorkspaceDialog when 2+ other workspaces exist.
 */
export function CopyToWorkspaceMenuItem({
    currentWorkspaceId,
    disabled,
    onCopyDirect,
    onOpenPicker,
}: CopyToWorkspaceMenuItemProps) {
    const { t } = useTranslation();
    const { data: workspaces = [] } = useWorkspaces();
    const otherWorkspaces = workspaces.filter((ws) => ws.id !== currentWorkspaceId);

    if (otherWorkspaces.length === 0) return null;

    if (otherWorkspaces.length === 1) {
        const target = otherWorkspaces[0];
        return (
            <DropdownMenuItem
                disabled={disabled}
                onClick={() => onCopyDirect(target)}
                className="cursor-pointer gap-2"
            >
                <Copy className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t("copy.copyToNamed", { name: target.name })}</span>
            </DropdownMenuItem>
        );
    }

    return (
        <DropdownMenuItem
            disabled={disabled}
            onClick={onOpenPicker}
            className="cursor-pointer gap-2"
        >
            <Copy className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t("copy.copyTo")}</span>
        </DropdownMenuItem>
    );
}

interface CopyToWorkspaceDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    currentWorkspaceId: string;
    itemLabel: string;
    isPending?: boolean;
    onSelectWorkspace: (targetWorkspace: Workspace) => void;
}

export function CopyToWorkspaceDialog({
    open,
    onOpenChange,
    currentWorkspaceId,
    itemLabel,
    isPending,
    onSelectWorkspace,
}: CopyToWorkspaceDialogProps) {
    const { t } = useTranslation();
    const { data: workspaces = [] } = useWorkspaces();
    const otherWorkspaces = workspaces.filter((ws) => ws.id !== currentWorkspaceId);

    if (otherWorkspaces.length < 2) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-sm min-w-0 overflow-x-hidden">
                <DialogHeader className="min-w-0">
                    <DialogTitle>{t("copy.dialogTitle")}</DialogTitle>
                    <DialogDescription className="truncate" title={itemLabel}>
                        {t("copy.dialogDesc", { item: itemLabel })}
                    </DialogDescription>
                </DialogHeader>

                <Command className="rounded-lg border border-border/70">
                    {otherWorkspaces.length > 4 && (
                        <CommandInput
                            className="text-sm"
                            placeholder={t("groups.searchWorkspacesPlaceholder")}
                        />
                    )}
                    <CommandList className="max-h-60">
                        <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
                            {t("groups.noWorkspaceFound")}
                        </CommandEmpty>
                        <CommandGroup>
                            {otherWorkspaces.map((ws) => {
                                const dotColor =
                                    WORKSPACE_COLORS[ws.color as WorkspaceColorKey] ?? DEFAULT_COLOR;
                                return (
                                    <CommandItem
                                        key={ws.id}
                                        value={`${ws.name} ${ws.id}`}
                                        disabled={isPending}
                                        onSelect={() => {
                                            onSelectWorkspace(ws);
                                            onOpenChange(false);
                                        }}
                                        className="cursor-pointer gap-2.5 py-2.5 text-sm select-none"
                                    >
                                        <span
                                            className="h-2.5 w-2.5 rounded-full shrink-0"
                                            style={{ backgroundColor: dotColor }}
                                            aria-hidden="true"
                                        />
                                        <span className="flex-1 min-w-0 truncate font-medium">
                                            {ws.name}
                                        </span>
                                    </CommandItem>
                                );
                            })}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </DialogContent>
        </Dialog>
    );
}
