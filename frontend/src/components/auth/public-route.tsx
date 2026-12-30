import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { ROUTES } from "@/config/routes";
import { getSafeRedirectPath } from "@/lib/utils";

export function PublicRoute() {
    const location = useLocation();
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const isAuthInitialized = useAuthStore((state) => state.isAuthInitialized);

    if (!isAuthInitialized) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
        );
    }

    if (isAuthenticated) {
        const redirectTo = getSafeRedirectPath(
            (location.state as { from?: { pathname?: string } } | null)?.from?.pathname,
            ROUTES.DASHBOARD
        );
        return <Navigate to={redirectTo} replace />;
    }

    return <Outlet />;
}
