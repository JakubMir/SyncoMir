import { useState } from "react";
import { ChevronDown, Filter, Layers, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from "@/components/ui/command.tsx";
import { Button } from "@/components/ui/button.tsx";
import { WORKSPACE_COLORS, type WorkspaceColorKey } from "@/config/icons/workspace-icons.ts";
import type { Workspace } from "@/types";

const DEFAULT_COLOR = Object.values(WORKSPACE_COLORS)[0];

interface GroupWorkspaceFilterBarProps {
    workspaces: Workspace[];
    selectedWorkspaceId: string | null;
    onSelect: (workspaceId: string | null) => void;
}

export function GroupWorkspaceFilterBar({
    workspaces,
    selectedWorkspaceId,
    onSelect,
}: GroupWorkspaceFilterBarProps) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    if (workspaces.length <= 1) return null;

    const selectedWorkspace = selectedWorkspaceId
        ? workspaces.find((w) => w.id === selectedWorkspaceId) ?? null
        : null;
    const selectedColor = selectedWorkspace
        ? WORKSPACE_COLORS[selectedWorkspace.color as WorkspaceColorKey] ?? DEFAULT_COLOR
        : null;

    return (
        <div className="inline-flex items-center gap-1.5 max-w-full">
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={t("groups.filterByWorkspace")}
                        title={selectedWorkspace?.name}
                        className="h-8 gap-2 text-xs font-medium px-2.5 max-w-64 cursor-pointer"
                    >
                        {selectedWorkspace && selectedColor ? (
                            <>
                                <span
                                    className="h-2 w-2 rounded-full shrink-0"
                                    style={{ backgroundColor: selectedColor }}
                                    aria-hidden="true"
                                />
                                <span className="truncate">{selectedWorkspace.name}</span>
                            </>
                        ) : (
                            <>
                                <Filter
                                    className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                                    aria-hidden="true"
                                />
                                <span className="truncate">
                                    {t("groups.allWorkspacesCount", { count: workspaces.length })}
                                </span>
                            </>
                        )}
                        <ChevronDown
                            className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                            aria-hidden="true"
                        />
                    </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-72 p-0">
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
                                <CommandItem
                                    value="__all__"
                                    data-checked={selectedWorkspaceId === null}
                                    onSelect={() => {
                                        onSelect(null);
                                        setOpen(false);
                                    }}
                                    className="cursor-pointer"
                                >
                                    <Layers
                                        className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span className="truncate">
                                        {t("groups.allWorkspacesCount", {
                                            count: workspaces.length,
                                        })}
                                    </span>
                                </CommandItem>
                            </CommandGroup>
                            <CommandSeparator />
                            <CommandGroup>
                                {workspaces.map((ws) => {
                                    const color =
                                        WORKSPACE_COLORS[ws.color as WorkspaceColorKey] ??
                                        DEFAULT_COLOR;
                                    return (
                                        <CommandItem
                                            key={ws.id}
                                            value={`${ws.name} ${ws.id}`}
                                            data-checked={selectedWorkspaceId === ws.id}
                                            onSelect={() => {
                                                onSelect(ws.id);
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

            {selectedWorkspace && (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => onSelect(null)}
                    aria-label={t("groups.clearFilterAria")}
                    className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
            )}
        </div>
    );
}
