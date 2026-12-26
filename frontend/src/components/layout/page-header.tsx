import React from "react";
import { matchPath, useLocation } from "react-router-dom";
import { useWorkspaces } from "@/hooks/use-workspaces.ts";
import { useWorkspaceGroups } from "@/hooks/use-groups.ts";
import {
    WORKSPACE_COLORS,
    WORKSPACE_ICONS,
    type WorkspaceColorKey,
    type WorkspaceIconKey,
} from "@/config/icons/workspace-icons.ts";
import { hexWithOpacity } from "@/lib/utils.ts";
import { AppIcon } from "@/components/app-icon.tsx";
import { GroupIconStack } from "@/components/group/group-icon-stack.tsx";

interface PageHeaderProps {
    title: string;
    description?: React.ReactNode;
    action?: React.ReactNode;
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
    const location = useLocation();
    const { data: workspaces = [] } = useWorkspaces();
    const { data: groups = [] } = useWorkspaceGroups();

    const wsMatch = matchPath({ path: "/workspace/:workspaceId/*" }, location.pathname);
    const activeWorkspace = wsMatch?.params?.workspaceId
        ? workspaces.find((ws) => ws.id === wsMatch.params.workspaceId)
        : null;

    const groupMatch = matchPath({ path: "/group/:groupId/*" }, location.pathname);
    const activeGroup = groupMatch?.params?.groupId
        ? groups.find((g) => g.id === groupMatch.params.groupId)
        : null;

    const iconData = activeWorkspace?.icon
        ? WORKSPACE_ICONS[activeWorkspace.icon as WorkspaceIconKey] || WORKSPACE_ICONS.HOUSE
        : null;

    const colorData = activeWorkspace?.color
        ? WORKSPACE_COLORS[activeWorkspace.color as WorkspaceColorKey]
        : null;

    const iconStyle = colorData
        ? {
              backgroundColor: hexWithOpacity(colorData, 0.12),
              borderColor: hexWithOpacity(colorData, 0.3),
          }
        : undefined;

    return (
        <div className="flex flex-row items-center sm:items-end justify-between gap-4 mb-4">
            <div className="min-w-0 flex-1">
                {activeWorkspace && iconData ? (
                    <div className="flex items-center gap-2.5 min-w-0 mb-1 sm:mb-2">
                        <div
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border shadow-xs"
                            style={iconStyle}
                        >
                            <AppIcon icon={iconData} className="size-5 p-0.5 text-foreground" />
                        </div>
                        <span className="text-base font-semibold text-foreground truncate">
                            {activeWorkspace.name}
                        </span>
                    </div>
                ) : activeGroup ? (
                    <div className="flex items-center gap-2.5 min-w-0 mb-1 sm:mb-2">
                        <GroupIconStack workspaces={activeGroup.workspaces} />
                        <span className="text-base font-semibold text-foreground truncate">
                            {activeGroup.name}
                        </span>
                    </div>
                ) : null}
                <h1 className="hidden md:block text-2xl font-bold tracking-tight text-foreground truncate mt-1">
                    {title}
                </h1>
                {description && (
                    <p className="text-sm text-muted-foreground mt-1 truncate" aria-live="polite">
                        {description}
                    </p>
                )}
            </div>

            {action && (
                <div className="shrink-0 flex items-center mt-1 sm:mt-0">{action}</div>
            )}
        </div>
    );
}
