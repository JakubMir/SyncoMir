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
import {Link, useLocation, useNavigate} from "react-router-dom";
import {buildRoute, ROUTES} from "@/config/routes.ts";
import {Logo} from "@/components/layout/logo.tsx";
import {DRAWER_ICONS} from "@/config/icons/drawer-icons.ts";
import {AppIcon} from "@/components/app-icon.tsx";
import type {AppIconType, Workspace} from "@/types";
import {useWorkspaces, WORKSPACES_QUERY_KEY} from "@/hooks/use-workspaces.ts";
import {
    WORKSPACE_COLORS, WORKSPACE_ICONS, type WorkspaceColorKey, type WorkspaceIconKey
} from "@/config/icons/workspace-icons.ts";
import {Plus, Search} from "lucide-react";
import {cn, hexWithOpacity} from "@/lib/utils.ts";
import {Input} from "@/components/ui/input.tsx";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import type {WorkspaceValues} from "@/lib/validations/workspace-schema.ts";
import {workspaceService} from "@/services/workspaceService.ts";
import {useState} from "react";
import WorkspaceDialog from "@/components/workspace/workspace-dialog.tsx";

interface SidebarItems {
    title: string,
    icon: AppIconType,
    to: string
}

export function AppSidebar() {
    const location = useLocation();

    const navigate = useNavigate();

    const queryClient = useQueryClient();

    const {data: workspaces = []} = useWorkspaces();

    const [searchQuery, setSearchQuery] = useState("");

    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

    // TODO move to workspace hook file
    const createWorkspaceMutation = useMutation({
        mutationFn: (values: WorkspaceValues) => workspaceService.createWorkspace(values),
        onSuccess: (newWorkspace) => {
            queryClient.invalidateQueries({queryKey: WORKSPACES_QUERY_KEY});
            setIsCreateDialogOpen(false);
            navigate(`/workspace/${newWorkspace.id}`);
        },
    });

    async function handleCreateWorkspace(values: WorkspaceValues) {
        await createWorkspaceMutation.mutateAsync(values)
    }

    const filteredWorkspaces = workspaces.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const match = location.pathname.match(/\/workspace\/([^\/]+)/);
    const activeWorkspaceId = match ? match[1] : null;

    const defaultWsId = activeWorkspaceId || (workspaces.length > 0 ? workspaces[0].id : "");

    const sidebarItems: SidebarItems[] = [
        { title: "All", icon: DRAWER_ICONS.OVERVIEW, to: ROUTES.DASHBOARD }
    ];

    // TODO add other routes
    if (defaultWsId) {
        sidebarItems.push(
            { title: "Shopping", icon: DRAWER_ICONS.SHOPPING, to: buildRoute.workspaceShopItems(defaultWsId) },
            { title: "Meal plan", icon: DRAWER_ICONS.FOOD, to: ROUTES.COMING_SOON },
            { title: "Tasks", icon: DRAWER_ICONS.TASKS, to: buildRoute.workspaceTasks(defaultWsId) }
        );
    }

    function WorkspaceMenuItem({workspace}: { workspace: Workspace }) {
        const wsUrl = `/workspace/${workspace.id}`;
        const settingsUrl = buildRoute.workspaceSettings(workspace.id);
        const isActive = location.pathname.startsWith(wsUrl);
        const iconData = WORKSPACE_ICONS[workspace.icon as WorkspaceIconKey] || WORKSPACE_ICONS.HOUSE;
        const colorData = WORKSPACE_COLORS[workspace.color as WorkspaceColorKey];

        const customStyle = {
            backgroundColor: hexWithOpacity(colorData, 0.12), borderColor: hexWithOpacity(colorData, 0.3)
        }

        return (<SidebarMenuItem>
                <SidebarMenuButton
                    asChild
                    tooltip={workspace.name}
                    isActive={isActive}
                    className="h-10 w-full group/ws-btn group-data-[collapsible=icon]:justify-center transition-all"
                >
                    <Link to={wsUrl} className="group-data-[collapsible=icon]:px-0">

                        {/* ICON WRAPPER */}
                        <div
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md shadow-sm border group-data-[collapsible=icon]:mr-0"
                            style={customStyle}>
                            <AppIcon
                                icon={iconData}
                                className={cn(isActive ? "text-(--sidebar-selected)" : "text-foreground", "p-0.5")}
                            />
                        </div>

                        <span
                            className="flex-1 truncate font-medium text-muted-foreground transition-colors group-hover/ws-btn:text-foreground group-data-[collapsible=icon]:hidden">
                                        {workspace.name}
                                    </span>

                        {/* SETTINGS (on hover) */}
                        <div
                            className={cn("ml-auto hidden h-6 w-6 items-center justify-center rounded-md border border-border bg-background/50 group-data-[collapsible=icon]:hidden", "hover:bg-accent hover:text-accent-foreground group-hover/ws-btn:flex", location.pathname === settingsUrl && "flex")}
                            onClick={(e) => {
                                e.preventDefault(); // Disable Link activation on settings click
                                navigate(settingsUrl);
                            }}>
                            <AppIcon
                                icon={{type: "iconify", icon: "mdi:settings"}}
                                className="h-2 w-2 text-muted-foreground p-0.5"
                            />
                        </div>

                    </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>)
    }

    // TODO mobile version
    return (<Sidebar collapsible="icon" className='select-none'>
        <SidebarHeader className="h-16 border-b justify-center">
            {/* OPENED */}
            <div className="flex items-center gap-2 w-full pl-1 group-data-[collapsible=icon]:hidden">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                    <Logo/>
                </div>
                <span className="text-base font-bold truncate">SyncoMir</span>
                <div className="ml-auto">
                    <SidebarTrigger className="cursor-pointer h-10 w-10"/>
                </div>
            </div>

            {/* CLOSED (Rail) */}
            <div className="hidden group-data-[collapsible=icon]:flex w-full items-center justify-center">
                <SidebarTrigger className="cursor-pointer h-10 w-10"/>
            </div>
        </SidebarHeader>

        {/* WORKSPACES */}
        {workspaces.length > 0 && (<SidebarGroup>
            <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden uppercase tracking-wider">
                Workspace
            </SidebarGroupLabel>

            <SidebarGroupContent>
                {/* INPUT FOR SEARCH */}
                <div className="mb-3 mt-1 group-data-[collapsible=icon]:hidden">
                    <div className="relative">
                        <Search
                            className="absolute left-2.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground/70"/>
                        <Input
                            type="search"
                            placeholder="Search workspace..."
                            onInput={(e) => setSearchQuery(e.currentTarget.value)}
                            className="h-8 rounded-md bg-muted/40 pl-8 text-sm shadow-none focus-visible:ring-1 border-input hover:bg-muted/60 transition-colors"
                        />
                    </div>
                </div>

                <SidebarMenu>
                    {filteredWorkspaces.length === 0 ? (<SidebarMenuItem>
                            <p className="text-sm font-medium pl-1 text-muted-foreground">
                                No workspaces found
                            </p>
                        </SidebarMenuItem>) : (filteredWorkspaces.map((ws) => {
                            return <WorkspaceMenuItem key={ws.id} workspace={ws}/>
                        }))}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>)}

        {/* SIDEBAR ITEMS */}
        <SidebarContent>
            <SidebarGroup>
                <SidebarGroupLabel
                    className="group-data-[collapsible=icon]:hidden uppercase tracking-wider">Overview</SidebarGroupLabel>
                <SidebarGroupContent>
                    <SidebarMenu>
                        {sidebarItems.map((item) => {
                            const isActive = location.pathname === item.to;

                            return (<SidebarMenuItem key={item.title}>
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
                            </SidebarMenuItem>);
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
                        <Plus className="h-5 w-5 shrink-0"/>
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
    </Sidebar>)
}