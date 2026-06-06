export const ROUTES = {
    COMING_SOON: '/coming',
    HOME: '/',
    LOGIN: '/login',
    REGISTER: '/register',
    DASHBOARD: '/dashboard',
    FORGOT_PASSWORD: "/forgot-password",
    RESET_PASSWORD: "/reset-password",
    WORKSPACE_SETTINGS: '/workspace/:workspaceId/settings',
} as const;

// Helper for real links for <Link to={...}>
export const buildRoute = {
    workspaceSettings: (workspaceId: string) => `/workspace/${workspaceId}/settings`,
};

export const getPageTitle = () => {
    if (location.pathname.includes('/settings')) {
        return "Workspace Settings";
    }
    if (location.pathname === ROUTES.DASHBOARD) {
        return "Overview - All";
    }
    if (location.pathname === ROUTES.COMING_SOON) {
        return "Coming Soon";
    }
    return "Dashboard"; // Fallback
};