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
    SidebarTrigger,
} from "@/components/ui/sidebar"
import { Link, useLocation, useNavigate } from "react-router-dom";
import { buildRoute, ROUTES } from "@/config/routes.ts";
import { Logo } from "@/components/layout/logo.tsx";
import { DRAWER_ICONS } from "@/config/icons/drawer-icons.ts";
import { AppIcon } from "@/components/app-icon.tsx";
import type { AppIconType, Workspace } from "@/types";
import { useCreateWorkspace, useWorkspaces } from "@/hooks/use-workspaces.ts";
import {
    WORKSPACE_COLORS, WORKSPACE_ICONS, type WorkspaceColorKey, type WorkspaceIconKey
} from "@/config/icons/workspace-icons.ts";
import { Plus, Search } from "lucide-react";
import { cn, hexWithOpacity } from "@/lib/utils.ts";
import { Input } from "@/components/ui/input.tsx";
import type { WorkspaceValues } from "@/lib/validations/workspace-schema.ts";
import { useState } from "react";
import WorkspaceDialog from "@/components/workspace/workspace-dialog.tsx";

interface SidebarItems {
    title: string;
    icon: AppIconType;
    to: string;
}

export function AppSidebar() {
    const location = useLocation();
    const navigate = useNavigate();
    const { data: workspaces = [] } = useWorkspaces();
    const [searchQuery, setSearchQuery] = useState("");
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const createMutation = useCreateWorkspace();

    async function handleCreateWorkspace(values: WorkspaceValues) {
        try {
            const newWorkspace = await createMutation.mutateAsync(values);
            setIsCreateDialogOpen(false);
            navigate(buildRoute.workspaceTasks(newWorkspace.id));
        } catch (error) {
            console.error("Failed to create workspace", error);
        }
    }

    const filteredWorkspaces = workspaces.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const match = location.pathname.match(/\/workspace\/([^/]+)(?:\/([^/]+))?/);
    const activeWorkspaceId = match ? match[1] : null;
    const currentSubRoute = match && match[2] ? match[2] : "tasks";

    const defaultWsId = activeWorkspaceId || (workspaces.length > 0 ? workspaces[0].id : "");

    const sidebarItems: SidebarItems[] = [
        { title: "All", icon: DRAWER_ICONS.OVERVIEW, to: ROUTES.DASHBOARD },
    ];

    if (defaultWsId) {
        sidebarItems.push(
            { title: "Shopping", icon: DRAWER_ICONS.SHOPPING, to: buildRoute.workspaceShopItems(defaultWsId) },
            { title: "Meal plan", icon: DRAWER_ICONS.FOOD, to: buildRoute.workspaceMeals(defaultWsId) },
            { title: "Tasks", icon: DRAWER_ICONS.TASKS, to: buildRoute.workspaceTasks(defaultWsId) }
        );
    }

    sidebarItems.push(
        { title: "Recipes", icon: DRAWER_ICONS.RECIPES, to: ROUTES.RECIPES }
    );

    function WorkspaceMenuItem({ workspace }: { workspace: Workspace }) {
        // Cílová URL zachovává otevřenou podsekci
        const targetUrl = `/workspace/${workspace.id}/${currentSubRoute}`;
        const settingsUrl = buildRoute.workspaceSettings(workspace.id);
        const wsPrefix = `/workspace/${workspace.id}`;
        const isActive = location.pathname.startsWith(wsPrefix);

        const iconData = WORKSPACE_ICONS[workspace.icon as WorkspaceIconKey] || WORKSPACE_ICONS.HOUSE;
        const colorData = WORKSPACE_COLORS[workspace.color as WorkspaceColorKey];
        const customStyle = {
            backgroundColor: hexWithOpacity(colorData, 0.12),
            borderColor: hexWithOpacity(colorData, 0.3)
        };

        return (
            <SidebarMenuItem>
                <SidebarMenuButton
                    asChild
                    tooltip={workspace.name}
                    isActive={isActive}
                    className="h-10 w-full group/ws-btn group-data-[collapsible=icon]:justify-center transition-all"
                >
                    <Link to={targetUrl} className="group-data-[collapsible=icon]:px-0">
                        {/* ICON WRAPPER */}
                        <div
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md shadow-sm border group-data-[collapsible=icon]:mr-0"
                            style={customStyle}
                        >
                            <AppIcon
                                icon={iconData}
                                className={cn(isActive ? "text-(--sidebar-selected)" : "text-foreground", "p-0.5")}
                            />
                        </div>
                        <span className="flex-1 truncate font-medium text-muted-foreground transition-colors group-hover/ws-btn:text-foreground group-data-[collapsible=icon]:hidden">
                            {workspace.name}
                        </span>

                        {/* SETTINGS (on hover) */}
                        <div
                            className={cn(
                                "ml-auto hidden h-6 w-6 items-center justify-center rounded-md border border-border bg-background/50 group-data-[collapsible=icon]:hidden",
                                "hover:bg-accent hover:text-accent-foreground group-hover/ws-btn:flex",
                                location.pathname === settingsUrl && "flex"
                            )}
                            onClick={(e) => {
                                e.preventDefault();
                                navigate(settingsUrl);
                            }}
                        >
                            <AppIcon
                                icon={{ type: "iconify", icon: "mdi:settings" }}
                                className="h-3 w-3 text-muted-foreground p-0.5"
                            />
                        </div>
                    </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
        );
    }

    return (
        <Sidebar collapsible="icon" className="select-none">
            <SidebarHeader className="h-16 border-b justify-center">
                <div className="flex items-center gap-2 w-full pl-1 group-data-[collapsible=icon]:hidden">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                        <Logo />
                    </div>
                    <span className="text-base font-bold truncate">SyncoMir</span>
                    <div className="ml-auto">
                        <SidebarTrigger className="cursor-pointer h-10 w-10" />
                    </div>
                </div>
                <div className="hidden group-data-[collapsible=icon]:flex w-full items-center justify-center">
                    <SidebarTrigger className="cursor-pointer h-10 w-10" />
                </div>
            </SidebarHeader>

            {/* WORKSPACES */}
            {workspaces.length > 0 && (
                <SidebarGroup>
                    <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden uppercase tracking-wider">
                        Workspace
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <div className="mb-3 mt-1 group-data-[collapsible=icon]:hidden">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground/70" />
                                <Input
                                    type="search"
                                    placeholder="Search workspace..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="h-8 rounded-md bg-muted/40 pl-8 text-sm shadow-none focus-visible:ring-0 border-input hover:bg-muted/60 transition-colors"
                                />
                            </div>
                        </div>
                        <SidebarMenu>
                            {filteredWorkspaces.length === 0 ? (
                                <SidebarMenuItem>
                                    <p className="text-sm font-medium pl-1 text-muted-foreground">
                                        No workspaces found
                                    </p>
                                </SidebarMenuItem>
                            ) : (
                                filteredWorkspaces.map((ws) => (
                                    <WorkspaceMenuItem key={ws.id} workspace={ws} />
                                ))
                            )}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            )}

            {/* SIDEBAR ITEMS */}
            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden uppercase tracking-wider">
                        Overview
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {sidebarItems.map((item) => {
                                const isActive = location.pathname === item.to;
                                return (
                                    <SidebarMenuItem key={item.title}>
                                        <SidebarMenuButton
                                            asChild
                                            tooltip={item.title}
                                            isActive={isActive}
                                            className="h-10 group-data-[collapsible=icon]:justify-center"
                                        >
                                            <Link to={item.to} className="group-data-[collapsible=icon]:px-0">
                                                <AppIcon
                                                    icon={item.icon}
                                                    className={isActive ? "text-(--sidebar-selected)" : "text-foreground"}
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
            </SidebarContent>

            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            onClick={() => setIsCreateDialogOpen(true)}
                            tooltip="Create workspace"
                            className="h-10 group-data-[collapsible=icon]:justify-center hover:bg-primary/10 hover:text-primary transition-colors"
                        >
                            <Plus className="h-5 w-5 shrink-0" />
                            <span className="group-data-[collapsible=icon]:hidden font-medium">
                                Create workspace
                            </span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>

            <WorkspaceDialog
                mode="create"
                open={isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
                onSubmit={handleCreateWorkspace}
            />
        </Sidebar>
    );
}

export default AppSidebar;