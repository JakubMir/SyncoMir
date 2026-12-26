import { WORKSPACE_COLORS, type WorkspaceColorKey } from "@/config/icons/workspace-icons.ts";
import { cn } from "@/lib/utils.ts";
import type { Workspace } from "@/types";

const DEFAULT_COLOR = Object.values(WORKSPACE_COLORS)[0];

interface WorkspaceBadgeProps {
    workspace: Workspace;
    className?: string;
}

export function WorkspaceBadge({ workspace, className }: WorkspaceBadgeProps) {
    const color = WORKSPACE_COLORS[workspace.color as WorkspaceColorKey] ?? DEFAULT_COLOR;

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 text-[0.6875rem] font-medium text-muted-foreground leading-4 max-w-32 shrink-0",
                className
            )}
            title={workspace.name}
        >
            <span
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundColor: color }}
                aria-hidden="true"
            />
            <span className="truncate">{workspace.name}</span>
        </span>
    );
}
