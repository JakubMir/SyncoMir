import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
    SidebarTrigger,
    useSidebar,
} from "@/components/ui/sidebar";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { buildRoute, ROUTES } from "@/config/routes.ts";
import { Logo } from "@/components/layout/logo.tsx";
import { DRAWER_ICONS } from "@/config/icons/drawer-icons.ts";
import { AppIcon } from "@/components/app-icon.tsx";
import type { AppIconType, Workspace, WorkspaceGroup } from "@/types";
import { useCreateWorkspace, useWorkspaces } from "@/hooks/use-workspaces.ts";
import {
    useCreateWorkspaceGroup,
    useWorkspaceGroups,
} from "@/hooks/use-groups.ts";
import {
    WORKSPACE_COLORS,
    WORKSPACE_ICONS,
    type WorkspaceColorKey,
    type WorkspaceIconKey,
} from "@/config/icons/workspace-icons.ts";
import { Plus, Search } from "lucide-react";
import { cn, hexWithOpacity } from "@/lib/utils.ts";
import { Input } from "@/components/ui/input.tsx";
import type { WorkspaceValues } from "@/lib/validations/workspace-schema.ts";
import type { GroupValues } from "@/lib/validations/group-schema.ts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CreateEntityDialog } from "@/components/workspace/create-entity-dialog.tsx";
import { GroupIconStack } from "@/components/group/group-icon-stack.tsx";
import NavUser from "@/components/layout/nav-user.tsx";

function formatGroupSubtitle(workspaces: Workspace[]): string {
    if (workspaces.length === 0) return "";
    if (workspaces.length === 1) return workspaces[0].name;
    if (workspaces.length === 2) return `${workspaces[0].name} + ${workspaces[1].name}`;
    return `${workspaces[0].name} + ${workspaces[1].name} +${workspaces.length - 2}`;
}

interface SidebarItems {
    title: string;
    icon: AppIconType;
    to: string;
}

const DEFAULT_WORKSPACE_COLOR = Object.values(WORKSPACE_COLORS)[0];

interface WorkspaceMenuItemProps {
    workspace: Workspace;
    pathname: string;
    isMobile: boolean;
    onCloseMobile: () => void;
}

// Hoisted outside AppSidebar so search keystrokes never remount workspace items (rerender-no-inline-components)
function WorkspaceMenuItem({
    workspace,
    pathname,
    isMobile,
    onCloseMobile,
}: WorkspaceMenuItemProps) {
    const { t } = useTranslation();
    const targetUrl = buildRoute.workspaceOverview(workspace.id);
    const settingsUrl = buildRoute.workspaceSettings(workspace.id);
    const wsPrefix = `/workspace/${workspace.id}`;
    const isActive = pathname.startsWith(wsPrefix);
    const iconData = WORKSPACE_ICONS[workspace.icon as WorkspaceIconKey] || WORKSPACE_ICONS.HOUSE;
    const colorData =
        WORKSPACE_COLORS[workspace.color as WorkspaceColorKey] ?? DEFAULT_WORKSPACE_COLOR;
    const customStyle = {
        backgroundColor: hexWithOpacity(colorData, 0.12),
        borderColor: hexWithOpacity(colorData, 0.3),
    };

    const handleMobileNavigate = () => {
        if (isMobile) {
            if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
            onCloseMobile();
        }
    };

    return (
        <SidebarMenuItem className="group/ws-row relative">
            <SidebarMenuButton
                asChild
                tooltip={workspace.name}
                isActive={isActive}
                className="h-10 [@media(max-height:720px)]:h-8.5 w-full group/ws-btn group-data-[collapsible=icon]:justify-center transition-colors pr-10 group-data-[collapsible=icon]:pr-0"
            >
                <Link
                    to={targetUrl}
                    onClick={handleMobileNavigate}
                    className="group-data-[collapsible=icon]:px-0"
                >
                    <div
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md shadow-sm border group-data-[collapsible=icon]:mr-0"
                        style={customStyle}
                    >
                        <AppIcon
                            icon={iconData}
                            className={cn(
                                isActive ? "text-(--sidebar-selected)" : "text-foreground",
                                "size-5 p-0.5"
                            )}
                        />
                    </div>
                    <span className="flex-1 truncate font-medium text-muted-foreground transition-colors group-hover/ws-btn:text-foreground group-data-[collapsible=icon]:hidden">
                        {workspace.name}
                    </span>
                </Link>
            </SidebarMenuButton>
            <Link
                to={settingsUrl}
                onClick={handleMobileNavigate}
                aria-label={t("nav.settingsFor", { name: workspace.name })}
                className={cn(
                    "absolute right-1.5 top-1/2 -translate-y-1/2 items-center justify-center rounded-md border border-border bg-background/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "hover:bg-accent hover:text-accent-foreground group-data-[collapsible=icon]:hidden!",
                    "flex md:hidden md:group-hover/ws-row:flex md:focus-visible:flex [@media(pointer:coarse)]:flex",
                    "h-7 w-7 shrink-0",
                    (isActive || pathname === settingsUrl) && "flex md:flex"
                )}
            >
                <AppIcon
                    icon={{ type: "iconify", icon: "mdi:settings" }}
                    className="h-4.5 w-4.5 text-muted-foreground"
                />
            </Link>
        </SidebarMenuItem>
    );
}

interface GroupMenuItemProps {
    group: WorkspaceGroup;
    pathname: string;
    isMobile: boolean;
    onCloseMobile: () => void;
}

function GroupMenuItem({
    group,
    pathname,
    isMobile,
    onCloseMobile,
}: GroupMenuItemProps) {
    const { t } = useTranslation();
    const targetUrl = buildRoute.groupOverview(group.id);
    const settingsUrl = buildRoute.groupSettings(group.id);
    const groupPrefix = `/group/${group.id}`;
    const isActive = pathname.startsWith(groupPrefix);
    const subtitle = formatGroupSubtitle(group.workspaces);

    const handleMobileNavigate = () => {
        if (isMobile) {
            if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
            onCloseMobile();
        }
    };

    return (
        <SidebarMenuItem className="group/grp-row relative">
            <SidebarMenuButton
                asChild
                tooltip={group.name}
                isActive={isActive}
                className="h-11 [@media(max-height:720px)]:h-9.5 w-full group/grp-btn group-data-[collapsible=icon]:h-10 group-data-[collapsible=icon]:justify-center transition-colors pr-10 group-data-[collapsible=icon]:pr-0"
            >
                <Link
                    to={targetUrl}
                    onClick={handleMobileNavigate}
                    className="group-data-[collapsible=icon]:px-0"
                >
                    <GroupIconStack
                        workspaces={group.workspaces}
                        surfaceClassName="bg-sidebar"
                    />
                    <div className="flex flex-1 flex-col min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
                        <span
                            className={cn(
                                "truncate font-medium transition-colors group-hover/grp-btn:text-foreground",
                                isActive ? "text-foreground" : "text-muted-foreground"
                            )}
                        >
                            {group.name}
                        </span>
                        {subtitle && (
                            <span className="truncate text-[0.6875rem] text-muted-foreground/75">
                                {subtitle}
                            </span>
                        )}
                    </div>
                </Link>
            </SidebarMenuButton>

            <Link
                to={settingsUrl}
                onClick={handleMobileNavigate}
                aria-label={t("groups.settingsFor", { name: group.name })}
                className={cn(
                    "absolute right-1.5 top-1/2 -translate-y-1/2 items-center justify-center rounded-md border border-border bg-background/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "hover:bg-accent hover:text-accent-foreground group-data-[collapsible=icon]:hidden!",
                    "flex md:hidden md:group-hover/grp-row:flex md:focus-visible:flex [@media(pointer:coarse)]:flex",
                    "h-7 w-7 shrink-0",
                    (isActive || pathname === settingsUrl) && "flex md:flex"
                )}
            >
                <AppIcon
                    icon={{ type: "iconify", icon: "mdi:settings" }}
                    className="h-4.5 w-4.5 text-muted-foreground"
                />
            </Link>
        </SidebarMenuItem>
    );
}

function AppSidebar() {
    const { t } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const { data: workspaces = [] } = useWorkspaces();
    const { data: groups = [] } = useWorkspaceGroups();
    const { isMobile, setOpenMobile } = useSidebar();
    const [searchQuery, setSearchQuery] = useState("");
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

    const createWorkspaceMutation = useCreateWorkspace();
    const createGroupMutation = useCreateWorkspaceGroup();

    async function handleCreateWorkspace(values: WorkspaceValues) {
        try {
            const newWorkspace = await createWorkspaceMutation.mutateAsync(values);
            setIsCreateDialogOpen(false);
            navigate(buildRoute.workspaceOverview(newWorkspace.id));
        } catch (error) {
            console.error("Failed to create workspace", error);
            toast.error(t("overview.failedToCreateWorkspace"));
            throw error;
        }
    }

    async function handleCreateGroup(values: GroupValues) {
        try {
            const newGroup = await createGroupMutation.mutateAsync(values);
            setIsCreateDialogOpen(false);
            navigate(buildRoute.groupOverview(newGroup.id));
        } catch (error) {
            console.error("Failed to create group", error);
            toast.error(t("groups.failedCreate"));
            throw error;
        }
    }

    const normalizedSearch = searchQuery.toLowerCase();
    const filteredGroups = groups.filter((g) => g.name.toLowerCase().includes(normalizedSearch));
    const filteredWorkspaces = workspaces.filter((ws) =>
        ws.name.toLowerCase().includes(normalizedSearch)
    );

    const groupMatch = location.pathname.match(/\/group\/([^/]+)/);
    const activeGroupId = groupMatch ? groupMatch[1] : null;
    const workspaceMatch = location.pathname.match(/\/workspace\/([^/]+)/);
    const activeWorkspaceId = workspaceMatch ? workspaceMatch[1] : null;
    const defaultWsId = activeWorkspaceId || (workspaces.length > 0 ? workspaces[0].id : "");

    const overviewItems: SidebarItems[] = activeGroupId
        ? [
              { title: t("nav.all"), icon: DRAWER_ICONS.OVERVIEW, to: buildRoute.groupOverview(activeGroupId) },
              { title: t("nav.shopping"), icon: DRAWER_ICONS.SHOPPING, to: buildRoute.groupShopItems(activeGroupId) },
              { title: t("nav.mealPlan"), icon: DRAWER_ICONS.FOOD, to: buildRoute.groupMeals(activeGroupId) },
              { title: t("nav.tasks"), icon: DRAWER_ICONS.TASKS, to: buildRoute.groupTasks(activeGroupId) },
          ]
        : defaultWsId
          ? [
                { title: t("nav.all"), icon: DRAWER_ICONS.OVERVIEW, to: buildRoute.workspaceOverview(defaultWsId) },
                { title: t("nav.shopping"), icon: DRAWER_ICONS.SHOPPING, to: buildRoute.workspaceShopItems(defaultWsId) },
                { title: t("nav.mealPlan"), icon: DRAWER_ICONS.FOOD, to: buildRoute.workspaceMeals(defaultWsId) },
                { title: t("nav.tasks"), icon: DRAWER_ICONS.TASKS, to: buildRoute.workspaceTasks(defaultWsId) },
            ]
          : [];

    const personalItems: SidebarItems[] = [
        { title: t("nav.recipes"), icon: DRAWER_ICONS.RECIPES, to: ROUTES.RECIPES },
    ];

    const hasListContent = workspaces.length > 0 || groups.length > 0;

    return (
        <>
            <Sidebar collapsible="icon" className="select-none">
                <SidebarHeader className="h-16 [@media(max-height:720px)]:h-12 border-b justify-center transition-colors">
                    <div className="flex items-center gap-2 w-full pl-1 group-data-[collapsible=icon]:hidden">
                        <Link
                            to={ROUTES.DASHBOARD}
                            onClick={() => isMobile && setOpenMobile(false)}
                            className="flex items-center gap-2 min-w-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                                <Logo />
                            </div>
                            <span className="text-base font-bold truncate">SyncoMir</span>
                        </Link>
                        <div className="ml-auto">
                            <SidebarTrigger className="cursor-pointer h-10 w-10" />
                        </div>
                    </div>
                    <div className="hidden group-data-[collapsible=icon]:flex w-full items-center justify-center">
                        <SidebarTrigger className="cursor-pointer h-10 w-10" />
                    </div>
                </SidebarHeader>

                <SidebarContent className="flex flex-col h-full min-h-0 overflow-hidden">
                    <SidebarGroup className="pb-0 shrink-0">
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {personalItems.map((item) => {
                                    const isActive = location.pathname.startsWith(item.to);
                                    return (
                                        <SidebarMenuItem key={item.to}>
                                            <SidebarMenuButton
                                                asChild
                                                tooltip={item.title}
                                                isActive={isActive}
                                                className="h-10 [@media(max-height:720px)]:h-8.5 group-data-[collapsible=icon]:justify-center"
                                            >
                                                <Link
                                                    to={item.to}
                                                    onClick={() => isMobile && setOpenMobile(false)}
                                                    className="group-data-[collapsible=icon]:px-0"
                                                >
                                                    <AppIcon
                                                        icon={item.icon}
                                                        className={
                                                            isActive
                                                                ? "text-(--sidebar-selected)"
                                                                : "text-foreground"
                                                        }
                                                    />
                                                    <span className="group-data-[collapsible=icon]:hidden">
                                                        {item.title}
                                                    </span>
                                                </Link>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    );
                                })}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>

                    {overviewItems.length > 0 && (
                        <SidebarGroup className="py-0 shrink-0">
                            <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden uppercase tracking-wider">
                                {t("nav.overview")}
                            </SidebarGroupLabel>
                            <SidebarGroupContent>
                                <SidebarMenu>
                                    {overviewItems.map((item) => {
                                        const isActive = location.pathname === item.to;
                                        return (
                                            <SidebarMenuItem key={item.to}>
                                                <SidebarMenuButton
                                                    asChild
                                                    tooltip={item.title}
                                                    isActive={isActive}
                                                    className="h-10 [@media(max-height:720px)]:h-8.5 group-data-[collapsible=icon]:justify-center"
                                                >
                                                    <Link
                                                        to={item.to}
                                                        onClick={() =>
                                                            isMobile && setOpenMobile(false)
                                                        }
                                                        className="group-data-[collapsible=icon]:px-0"
                                                    >
                                                        <AppIcon
                                                            icon={item.icon}
                                                            className={
                                                                isActive
                                                                    ? "text-(--sidebar-selected)"
                                                                    : "text-foreground"
                                                            }
                                                        />
                                                        <span className="group-data-[collapsible=icon]:hidden">
                                                            {item.title}
                                                        </span>
                                                    </Link>
                                                </SidebarMenuButton>
                                            </SidebarMenuItem>
                                        );
                                    })}
                                </SidebarMenu>
                            </SidebarGroupContent>
                        </SidebarGroup>
                    )}

                    {/* UNIFIED GROUPS + WORKSPACES SEARCH & SCROLL AREA */}
                    {hasListContent && (
                        <SidebarGroup className="flex-1 flex flex-col min-h-0 pt-1">
                            <div className="mb-2 mt-1 group-data-[collapsible=icon]:hidden shrink-0">
                                <div className="relative">
                                    <Search
                                        aria-hidden="true"
                                        className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/70"
                                    />
                                    <Input
                                        type="search"
                                        aria-label={t("nav.searchWorkspace")}
                                        placeholder={t("nav.searchWorkspace")}
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="h-8 rounded-md bg-muted/40 pl-8 text-sm shadow-none focus-visible:ring-1 border-input hover:bg-muted/60 transition-colors"
                                    />
                                </div>
                            </div>

                            <SidebarGroupContent className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden space-y-3 group-data-[collapsible=icon]:[scrollbar-width:none] group-data-[collapsible=icon]:[&::-webkit-scrollbar]:hidden">
                                {groups.length > 0 &&
                                    (filteredGroups.length > 0 || !searchQuery) && (
                                        <div>
                                            <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden uppercase tracking-wider px-2 h-6">
                                                {t("nav.groups")}
                                            </SidebarGroupLabel>
                                            <SidebarMenu>
                                                {filteredGroups.map((group) => (
                                                    <GroupMenuItem
                                                        key={group.id}
                                                        group={group}
                                                        pathname={location.pathname}
                                                        isMobile={isMobile}
                                                        onCloseMobile={() => setOpenMobile(false)}
                                                    />
                                                ))}
                                            </SidebarMenu>
                                        </div>
                                    )}

                                {workspaces.length > 0 && (
                                    <div>
                                        <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden uppercase tracking-wider px-2 h-6">
                                            {t("nav.workspaces")}
                                        </SidebarGroupLabel>
                                        <SidebarMenu>
                                            {filteredWorkspaces.length === 0 ? (
                                                filteredGroups.length === 0 && (
                                                    <SidebarMenuItem>
                                                        <p className="text-sm font-medium pl-2 text-muted-foreground">
                                                            {t("nav.noWorkspacesFound")}
                                                        </p>
                                                    </SidebarMenuItem>
                                                )
                                            ) : (
                                                filteredWorkspaces.map((ws) => (
                                                    <WorkspaceMenuItem
                                                        key={ws.id}
                                                        workspace={ws}
                                                        pathname={location.pathname}
                                                        isMobile={isMobile}
                                                        onCloseMobile={() => setOpenMobile(false)}
                                                    />
                                                ))
                                            )}
                                        </SidebarMenu>
                                    </div>
                                )}
                            </SidebarGroupContent>
                        </SidebarGroup>
                    )}
                </SidebarContent>

                <SidebarSeparator className="mx-0 group-data-[collapsible=icon]:hidden shrink-0" />

                <SidebarFooter className="shrink-0 p-2 [@media(max-height:720px)]:p-1.5">
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton
                                onClick={() => {
                                    if (document.activeElement instanceof HTMLElement) {
                                        document.activeElement.blur();
                                    }
                                    setIsCreateDialogOpen(true);
                                    if (isMobile) {
                                        setOpenMobile(false);
                                    }
                                }}
                                tooltip={t("nav.create")}
                                className="h-10 [@media(max-height:720px)]:h-8.5 group-data-[collapsible=icon]:justify-center hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer"
                            >
                                <Plus className="h-5 w-5 shrink-0" />
                                <span className="group-data-[collapsible=icon]:hidden font-medium">
                                    {t("nav.create")}
                                </span>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <div className="hidden md:block">
                            <NavUser />
                        </div>
                    </SidebarMenu>
                </SidebarFooter>
            </Sidebar>

            <CreateEntityDialog
                open={isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
                workspaces={workspaces}
                onCreateWorkspace={handleCreateWorkspace}
                onCreateGroup={handleCreateGroup}
            />
        </>
    );
}

export default AppSidebar;
