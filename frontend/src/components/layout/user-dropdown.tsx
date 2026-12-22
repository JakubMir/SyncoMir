import React from "react";
import { Languages, LogOut, Moon, Settings, Sun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthStore } from "@/store/authStore";
import { useTheme } from "@/components/theme-context";
import { authService } from "@/services/authService";
import { ROUTES } from "@/config/routes";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { getCurrentLanguage } from "@/i18n";

interface UserDropdownProps {
    children: React.ReactNode;
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
}

function UserDropdown({ children, side = "bottom", align = "end" }: UserDropdownProps) {
    const user = useAuthStore((state) => state.user);
    const { resolvedTheme, setTheme } = useTheme();
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();

    if (!user) return null;

    const currentLang = getCurrentLanguage();

    const handleLogout = async () => {
        await authService.logout();
        navigate(ROUTES.HOME);
    };

    const handleToggleLanguage = () => {
        void i18n.changeLanguage(currentLang === "cs" ? "en" : "cs");
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 rounded-lg" side={side} align={align} sideOffset={12}>
                <DropdownMenuLabel className="p-0 font-normal">
                    <div className="flex items-center gap-2 px-2 py-1.5 text-left text-sm">
                        <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-primary text-white text-xs font-medium">
                                {getInitials(user.name)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                            <span className="truncate font-semibold">{user.name}</span>
                            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                        </div>
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate(ROUTES.ACCOUNT_SETTINGS)} className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
                    {t("nav.accountSettings")}
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                    className="cursor-pointer"
                >
                    {resolvedTheme === "dark" ? (
                        <Sun className="mr-2 h-4 w-4" aria-hidden="true" />
                    ) : (
                        <Moon className="mr-2 h-4 w-4" aria-hidden="true" />
                    )}
                    {t("nav.toggleTheme")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleToggleLanguage} className="cursor-pointer justify-between">
                    <span className="flex items-center">
                        <Languages className="mr-2 h-4 w-4" aria-hidden="true" />
                        {t("common.language")}
                    </span>
                    <span className="text-xs font-semibold text-muted-foreground uppercase">
                        {currentLang === "cs" ? "CZ" : "EN"}
                    </span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                >
                    <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                    {t("nav.logOut")}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export default UserDropdown;
