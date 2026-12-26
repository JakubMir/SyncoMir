import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command.tsx";
import { Button } from "@/components/ui/button.tsx";
import { WORKSPACE_COLORS, type WorkspaceColorKey } from "@/config/icons/workspace-icons.ts";
import { cn } from "@/lib/utils.ts";
import type { Workspace } from "@/types";

const DEFAULT_COLOR = Object.values(WORKSPACE_COLORS)[0];

interface WorkspaceTargetSelectorProps {
    workspaces: Workspace[];
    value: string;
    onChange: (workspaceId: string) => void;
    disabled?: boolean;
    className?: string;
}

export function WorkspaceTargetSelector({
    workspaces,
    value,
    onChange,
    disabled = false,
    className,
}: WorkspaceTargetSelectorProps) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    const selected = workspaces.find((w) => w.id === value) ?? workspaces[0];
    if (!selected) return null;

    const selectedColor = WORKSPACE_COLORS[selected.color as WorkspaceColorKey] ?? DEFAULT_COLOR;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled || workspaces.length <= 1}
                    aria-label={t("groups.targetWorkspaceAria")}
                    title={selected.name}
                    className={cn(
                        "h-8 gap-2 text-xs font-medium px-2.5 max-w-48 cursor-pointer",
                        className
                    )}
                >
                    <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: selectedColor }}
                        aria-hidden="true"
                    />
                    <span className="truncate">{selected.name}</span>
                    {workspaces.length > 1 && (
                        <ChevronDown
                            className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                            aria-hidden="true"
                        />
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-0">
                <Command>
                    {workspaces.length > 4 && (
                        <CommandInput
                            className="text-sm"
                            placeholder={t("groups.searchWorkspacesPlaceholder")}
                        />
                    )}
                    <CommandList>
                        <CommandEmpty className="py-3 text-center text-xs text-muted-foreground">
                            {t("groups.noWorkspaceFound")}
                        </CommandEmpty>
                        <CommandGroup>
                            {workspaces.map((ws) => {
                                const color =
                                    WORKSPACE_COLORS[ws.color as WorkspaceColorKey] ??
                                    DEFAULT_COLOR;
                                return (
                                    <CommandItem
                                        key={ws.id}
                                        value={`${ws.name} ${ws.id}`}
                                        data-checked={ws.id === selected.id}
                                        onSelect={() => {
                                            onChange(ws.id);
                                            setOpen(false);
                                        }}
                                        className="cursor-pointer"
                                    >
                                        <span
                                            className="h-2 w-2 rounded-full shrink-0"
                                            style={{ backgroundColor: color }}
                                            aria-hidden="true"
                                        />
                                        <span className="truncate" title={ws.name}>
                                            {ws.name}
                                        </span>
                                    </CommandItem>
                                );
                            })}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
