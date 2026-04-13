import {Button} from "@/components/ui/button.tsx";
import {Link, useNavigate} from "react-router-dom"
import {ModeToggle} from "@/components/mode-toggle.tsx";
import {ROUTES} from "@/config/routes.ts";
import {useAuthStore} from "@/store/authStore.ts";
import {
    DropdownMenu,
    DropdownMenuContent, DropdownMenuItem,
    DropdownMenuLabel, DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu.tsx";
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import LogoutIcon from '@mui/icons-material/Logout';
import DashboardIcon from '@mui/icons-material/Dashboard';
import {authService} from "@/services/authService.ts";

function Navbar(){
    const { isAuthenticated, user } = useAuthStore();

    const navigate = useNavigate();

    const handleLogout = async () => {
        await authService.logout();
        navigate(ROUTES.HOME);
    };
    return <header className="flex items-center justify-between px-8 py-2  backdrop-blur-md sticky top-0 z-50">
        <Link to={ROUTES.HOME} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <span className="text-xl font-bold tracking-tight">HomeSync</span>
        </Link>

        <div className="flex items-center gap-4">
            <ModeToggle />
            {isAuthenticated ? (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="rounded-full">
                            <AccountCircleIcon fontSize="large" className="text-foreground hover:text-foreground transition-colors" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56 mt-2">
                        <DropdownMenuLabel>
                            <div className="flex flex-col space-y-1">
                                <p className="text-sm font-medium leading-none">{user?.name}</p>
                                <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => navigate(ROUTES.DASHBOARD)} className="cursor-pointer">
                            <DashboardIcon className="mr-2 h-4 w-4" />
                            <span>Dashboard</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive">
                            <LogoutIcon className="mr-2 h-4 w-4" />
                            <span>Log out</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : (
                <Button variant="ghost" asChild className="font-medium text-muted-foreground hover:text-foreground">
                    <Link to={ROUTES.LOGIN}>Sign In</Link>
                </Button>
            )}
        </div>
    </header>
}

export default Navbar