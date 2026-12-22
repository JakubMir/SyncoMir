import {matchPath} from "react-router-dom";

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
    ACCOUNT_SETTINGS: '/account',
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

const ROUTE_TITLES = [
    { path: ROUTES.WORKSPACE_SETTINGS, title: "Workspace Settings" },
    { path: ROUTES.WORKSPACE_TASKS, title: "Tasks" },
    { path: ROUTES.WORKSPACE_SHOP_ITEMS, title: "Shopping List" },
    { path: ROUTES.WORKSPACE_MEALS, title: "Meal Plan" },
    { path: ROUTES.WORKSPACE_OVERVIEW, title: "Overview" },
    { path: ROUTES.RECIPES_EDIT, title: "Edit Recipe" },
    { path: ROUTES.RECIPES_NEW, title: "New Recipe" },
    { path: ROUTES.RECIPES, title: "Recipes" },
    { path: ROUTES.ACCOUNT_SETTINGS, title: "Account Settings" },
    { path: ROUTES.COMING_SOON, title: "Coming Soon" },
];

export const getPageTitle = (pathname: string = window.location.pathname) => {
    for (const route of ROUTE_TITLES) {
        if (matchPath({ path: route.path, end: true }, pathname)) {
            return route.title;
        }
    }
    return "Dashboard";
};