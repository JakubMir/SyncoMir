import { ChevronsUpDown } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { useAuthStore } from "@/store/authStore";
import { getInitials } from "@/lib/utils";
import UserDropdown from "@/components/layout/user-dropdown";

function NavUser() {
    const { isMobile } = useSidebar();
    const user = useAuthStore((state) => state.user);

    if (!user) return null;

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <UserDropdown
                    side={isMobile ? "bottom" : "right"}
                    align="end"
                    trigger={
                        <SidebarMenuButton
                            size="lg"
                            className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground outline-none"
                        >
                            <Avatar className="h-8 w-8">
                                <AvatarFallback className="bg-primary text-white text-xs font-medium">
                                    {getInitials(user.name)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="grid flex-1 text-left text-sm leading-tight">
                                <span className="truncate font-semibold">{user.name}</span>
                                <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                            </div>
                            <ChevronsUpDown className="ml-auto size-4" />
                        </SidebarMenuButton>
                    }
                />
            </SidebarMenuItem>
        </SidebarMenu>
    );
}

export default NavUser;