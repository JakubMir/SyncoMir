export const ROUTES = {
    COMING_SOON: '/coming',
    HOME: '/',
    LOGIN: '/login',
    REGISTER: '/register',
    DASHBOARD: '/dashboard',
    FORGOT_PASSWORD: "/forgot-password",
    RESET_PASSWORD: "/reset-password",
    WORKSPACE_OVERVIEW: '/workspace/:workspaceId',
    WORKSPACE_SETTINGS: '/workspace/:workspaceId/settings',
    WORKSPACE_TASKS: '/workspace/:workspaceId/tasks',
} as const;

// Helper for real links for <Link to={...}>
export const buildRoute = {
    workspaceSettings: (workspaceId: string) => `/workspace/${workspaceId}/settings`,
    workspaceTasks: (workspaceId: string) => `/workspace/${workspaceId}/tasks`,
    workspaceOverview: (workspaceId: string) => `/workspace/${workspaceId}`,
};

export const getPageTitle = () => {
    const pathname = location.pathname;

    if (pathname.includes('/settings')) return "Workspace Settings";
    if (pathname.includes('/tasks')) return "Tasks";
    if (pathname === ROUTES.DASHBOARD) return "Overview - All";
    if (pathname === ROUTES.COMING_SOON) return "Coming Soon";

    return "Dashboard";
};