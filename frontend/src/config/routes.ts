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
    WORKSPACE_SHOP_ITEMS: '/workspace/:workspaceId/shop-items',
    WORKSPACE_MEALS: '/workspace/:workspaceId/meals',
    RECIPES: '/recipes',
    RECIPES_NEW: '/recipes/new',
    RECIPES_EDIT: '/recipes/:recipeId/edit',
} as const;

// Helper for real links for <Link to={...}>
export const buildRoute = {
    workspaceSettings: (workspaceId: string) => `/workspace/${workspaceId}/settings`,
    workspaceTasks: (workspaceId: string) => `/workspace/${workspaceId}/tasks`,
    workspaceOverview: (workspaceId: string) => `/workspace/${workspaceId}`,
    workspaceShopItems: (workspaceId: string) => `/workspace/${workspaceId}/shop-items`,
    workspaceMeals: (workspaceId: string) => `/workspace/${workspaceId}/meals`,
    recipeEdit: (recipeId: string) => `/recipes/${recipeId}/edit`,
};

export const getPageTitle = () => {
    const pathname = location.pathname;

    if (pathname.includes('/settings')) return "Workspace Settings";
    if (pathname.includes('/tasks')) return "Tasks";
    if (pathname.includes('/shop-items')) return "Shop Items";
    if (pathname.includes('/meals')) return "Meal plan";
    if (pathname === ROUTES.RECIPES) return "Recipes";
    if (pathname === ROUTES.DASHBOARD) return "Overview - All";
    if (pathname === ROUTES.COMING_SOON) return "Coming Soon";

    return "Dashboard";
};