import { Layers } from "lucide-react";
import {
    WORKSPACE_COLORS,
    WORKSPACE_ICONS,
    type WorkspaceColorKey,
    type WorkspaceIconKey,
} from "@/config/icons/workspace-icons.ts";
import { AppIcon } from "@/components/app-icon.tsx";
import { cn, hexWithOpacity } from "@/lib/utils.ts";
import type { Workspace } from "@/types";

const DEFAULT_COLOR = Object.values(WORKSPACE_COLORS)[0];

interface GroupIconStackProps {
    workspaces: Workspace[];
    /** Solid surface color behind the front tile to cleanly mask the overlap in light & dark mode. */
    surfaceClassName?: string;
    className?: string;
}

export function GroupIconStack({
    workspaces,
    surfaceClassName = "bg-background",
    className,
}: GroupIconStackProps) {
    if (workspaces.length === 0) {
        return (
            <div
                className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted/40 text-muted-foreground",
                    className
                )}
            >
                <Layers className="size-4!" aria-hidden="true" />
            </div>
        );
    }

    if (workspaces.length === 1) {
        const ws = workspaces[0];
        const iconData = WORKSPACE_ICONS[ws.icon as WorkspaceIconKey] || WORKSPACE_ICONS.HOUSE;
        const colorData = WORKSPACE_COLORS[ws.color as WorkspaceColorKey] ?? DEFAULT_COLOR;
        return (
            <div
                className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border shadow-xs",
                    className
                )}
                style={{
                    backgroundColor: hexWithOpacity(colorData, 0.12),
                    borderColor: hexWithOpacity(colorData, 0.3),
                }}
            >
                <AppIcon icon={iconData} className="size-5! p-0.5 text-foreground" />
            </div>
        );
    }

    const first = workspaces[0];
    const second = workspaces[1];
    const firstIcon = WORKSPACE_ICONS[first.icon as WorkspaceIconKey] || WORKSPACE_ICONS.HOUSE;
    const secondIcon = WORKSPACE_ICONS[second.icon as WorkspaceIconKey] || WORKSPACE_ICONS.HOUSE;
    const firstColor = WORKSPACE_COLORS[first.color as WorkspaceColorKey] ?? DEFAULT_COLOR;
    const secondColor = WORKSPACE_COLORS[second.color as WorkspaceColorKey] ?? DEFAULT_COLOR;

    return (
        <div className={cn("relative h-7 w-7 shrink-0", className)} aria-hidden="true">
            {/* Back (top-left) workspace tile */}
            <div
                className="absolute top-0 left-0 flex h-[19px] w-[19px] items-center justify-center rounded-[5px] border shadow-2xs"
                style={{
                    backgroundColor: hexWithOpacity(firstColor, 0.14),
                    borderColor: hexWithOpacity(firstColor, 0.38),
                }}
            >
                <AppIcon icon={firstIcon} className="size-3! text-foreground" />
            </div>

            {/* Front (bottom-right) workspace tile with solid surface backing for crisp dark-mode overlap */}
            <div
                className={cn(
                    "absolute bottom-0 right-0 h-[19px] w-[19px] rounded-[5px]",
                    surfaceClassName
                )}
            >
                <div
                    className="flex h-full w-full items-center justify-center rounded-[5px] border shadow-xs"
                    style={{
                        backgroundColor: hexWithOpacity(secondColor, 0.16),
                        borderColor: hexWithOpacity(secondColor, 0.45),
                    }}
                >
                    <AppIcon icon={secondIcon} className="size-3! text-foreground" />
                </div>
            </div>
        </div>
    );
}
