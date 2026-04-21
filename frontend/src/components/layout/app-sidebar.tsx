import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarTrigger,
} from "@/components/ui/sidebar"
import {GridView, RestaurantMenu, ShoppingCart, TaskAlt} from "@mui/icons-material";
import {Link, useLocation} from "react-router-dom";
import {ROUTES} from "@/config/routes.ts";
import {Logo} from "@/components/layout/logo.tsx";

export function AppSidebar() {
    const location = useLocation();

    // TODO add other routes
    const sidebarItems = [
        { title: "All", icon: <GridView />, to: ROUTES.DASHBOARD },
        { title: "Shopping", icon: <ShoppingCart />, to: "#" },
        { title: "Meal plan", icon: <RestaurantMenu />, to: "#" },
        { title: "Tasks", icon: <TaskAlt />, to: "#" },
    ];

    return (
        <Sidebar collapsible="icon">
            <SidebarHeader className="h-16 border-b justify-center">
                {/* OPENED */}
                <div className="flex items-center gap-2 w-full pl-1 group-data-[collapsible=icon]:hidden">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center">
                        <Logo />
                    </div>
                    <span className="text-base font-bold truncate">SyncoMir</span>
                    <div className="ml-auto">
                        <SidebarTrigger className="cursor-pointer h-10 w-10" />
                    </div>
                </div>

                {/* CLOSED (Rail) */}
                <div className="hidden group-data-[collapsible=icon]:flex w-full items-center justify-center">
                    <SidebarTrigger className="cursor-pointer h-10 w-10" />
                </div>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel className="group-data-[collapsible=icon]:hidden">Overview</SidebarGroupLabel>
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
                                                <span className={isActive ? "text-(--sidebar-selected)" : "text-foreground"}>
                                                    {item.icon}
                                                </span>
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
        </Sidebar>
    )
}