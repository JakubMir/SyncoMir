import {SidebarProvider} from "@/components/ui/sidebar"

import {useAuthStore} from "@/store/authStore"
import {AppSidebar} from "@/components/layout/app-sidebar.tsx";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu.tsx";
import {ROUTES} from "@/config/routes.ts";
import {useNavigate} from "react-router-dom";
import {authService} from "@/services/authService.ts";
import {Avatar, AvatarFallback, AvatarImage} from "@/components/ui/avatar.tsx";
import {ChevronDown, LogOut, Moon, Settings, Sun, UserIcon} from "lucide-react";
import {useTheme} from "@/components/theme-provider.tsx";
import {TooltipProvider} from "@/components/ui/tooltip.tsx";

function DashboardLayout({children}: { children: React.ReactNode }) {
    const {user} = useAuthStore();

    const navigate = useNavigate();

    const {theme, setTheme} = useTheme();

    const toggleTheme = () => {
        setTheme(theme === "dark" ? "light" : "dark");
    };

    const handleLogout = async () => {
        await authService.logout();
        navigate(ROUTES.HOME);
    };

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2)
    };

    return (<TooltipProvider delayDuration={0}>
            <SidebarProvider>
                <AppSidebar/>

                <main className="flex w-full flex-col bg-muted/20 min-h-screen">
                    <header
                        className="flex h-16 shrink-0 items-center gap-2 border-b px-4 justify-between bg-background">
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg font-semibold tracking-tight">Overview - All</h1>
                        </div>

                        <DropdownMenu>
                            <DropdownMenuTrigger
                                className="flex items-center gap-2 outline-none cursor-pointer p-1 rounded-full hover:bg-muted/50 transition-colors">
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src="" alt={user?.name || "User"}/>
                                    <AvatarFallback className="bg-primary text-white text-xs font-medium">
                                        {user?.name ? getInitials(user.name) : "U"}
                                    </AvatarFallback>
                                </Avatar>
                                <span className="text-sm font-medium mr-1 hidden sm:inline-block">
                    {user?.name}
                  </span>
                                <ChevronDown className="h-4 w-4 text-muted-foreground hidden sm:inline-block"/>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuLabel className="font-normal">
                                    <div className="flex flex-col space-y-1">
                                        <p className="text-sm font-medium leading-none">{user?.name}</p>
                                        <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                                    </div>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator/>
                                <DropdownMenuItem className="cursor-pointer">
                                    <UserIcon className="mr-2 h-4 w-4"/>
                                    <span>Profile (TODO)</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem className="cursor-pointer">
                                    <Settings className="mr-2 h-4 w-4"/>
                                    <span>Preferences (TODO)</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem className="cursor-pointer" onClick={toggleTheme}>
                                    {theme === "dark" ? <Sun className="mr-2 h-4 w-4"/> :
                                        <Moon className="mr-2 h-4 w-4"/>}
                                    <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator/>
                                <DropdownMenuItem
                                    className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                                    onClick={handleLogout}>
                                    <LogOut className="mr-2 h-4 w-4"/>
                                    <span>Log out</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </header>

                    <div className="flex-1 p-4 md:p-6 lg:p-8">
                        {children}
                    </div>
                </main>
            </SidebarProvider>
        </TooltipProvider>)
}

export default DashboardLayout;