import {useLocation} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {SidebarProvider, SidebarTrigger} from "@/components/ui/sidebar";
import AppSidebar from "@/components/layout/app-sidebar.tsx";
import {getPageTitle} from "@/config/routes.ts";
import {TooltipProvider} from "@/components/ui/tooltip.tsx";
import {useUserRealtimeSync} from "@/hooks/use-user-realtime-sync.ts";
import {Avatar, AvatarFallback} from "@/components/ui/avatar.tsx";
import {getInitials} from "@/lib/utils.ts";
import UserDropdown from "@/components/layout/user-dropdown.tsx";
import {useAuthStore} from "@/store/authStore.ts";

function DashboardLayout({children}: { children: React.ReactNode }) {
    useUserRealtimeSync();
    const { t } = useTranslation();
    const user = useAuthStore((state) => state.user);
    const { pathname } = useLocation();

    return (<TooltipProvider delayDuration={0}>
        <SidebarProvider>
            <AppSidebar/>
            <main className="flex flex-1 min-w-0 w-full flex-col bg-muted/20">
                <header
                    className="flex md:hidden select-none h-14 shrink-0 items-center gap-2 border-b px-4 justify-between bg-background sticky top-0 z-40">
                    <div className="flex items-center w-12 shrink-0">
                        <SidebarTrigger className="-ml-1"/>
                    </div>
                    <div className="flex-1 text-center truncate px-2">
                        <h1 className="text-md font-semibold tracking-tight truncate">{getPageTitle(pathname)}</h1>
                    </div>
                    <div className="flex items-center justify-end w-12 shrink-0">
                        <UserDropdown side="bottom" align="end">
                            <button
                                type="button"
                                aria-label={t("nav.userMenu")}
                                className="outline-none rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-background focus-visible:ring-primary transition-shadow cursor-pointer">
                                <Avatar className="h-8 w-8">
                                    <AvatarFallback
                                        className="bg-primary text-white text-xs font-medium">
                                        {user?.name ? getInitials(user.name) : "U"}
                                    </AvatarFallback>
                                </Avatar>
                            </button>
                        </UserDropdown>
                    </div>
                </header>
                <div className="flex flex-1 flex-col p-4 md:p-6 lg:p-8">
                    {children}
                </div>
            </main>
        </SidebarProvider>
    </TooltipProvider>);
}

export default DashboardLayout;