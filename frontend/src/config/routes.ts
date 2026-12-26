import { matchPath } from "react-router-dom";
import i18n from "@/i18n";

export const ROUTES = {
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
    GROUP_OVERVIEW: '/group/:groupId',
    GROUP_SETTINGS: '/group/:groupId/settings',
    GROUP_TASKS: '/group/:groupId/tasks',
    GROUP_SHOP_ITEMS: '/group/:groupId/shop-items',
    GROUP_MEALS: '/group/:groupId/meals',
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
    groupOverview: (groupId: string) => `/group/${groupId}`,
    groupSettings: (groupId: string) => `/group/${groupId}/settings`,
    groupTasks: (groupId: string) => `/group/${groupId}/tasks`,
    groupShopItems: (groupId: string) => `/group/${groupId}/shop-items`,
    groupMeals: (groupId: string) => `/group/${groupId}/meals`,
    recipeEdit: (recipeId: string) => `/recipes/${recipeId}/edit`,
};

const ROUTE_TITLES = [
    { path: ROUTES.WORKSPACE_SETTINGS, titleKey: "routes.workspaceSettings" },
    { path: ROUTES.WORKSPACE_TASKS, titleKey: "routes.tasks" },
    { path: ROUTES.WORKSPACE_SHOP_ITEMS, titleKey: "routes.shoppingList" },
    { path: ROUTES.WORKSPACE_MEALS, titleKey: "routes.mealPlan" },
    { path: ROUTES.WORKSPACE_OVERVIEW, titleKey: "routes.overview" },
    { path: ROUTES.GROUP_SETTINGS, titleKey: "routes.groupSettings" },
    { path: ROUTES.GROUP_TASKS, titleKey: "routes.tasks" },
    { path: ROUTES.GROUP_SHOP_ITEMS, titleKey: "routes.shoppingList" },
    { path: ROUTES.GROUP_MEALS, titleKey: "routes.mealPlan" },
    { path: ROUTES.GROUP_OVERVIEW, titleKey: "routes.overview" },
    { path: ROUTES.RECIPES_EDIT, titleKey: "routes.editRecipe" },
    { path: ROUTES.RECIPES_NEW, titleKey: "routes.newRecipe" },
    { path: ROUTES.RECIPES, titleKey: "routes.recipes" },
    { path: ROUTES.ACCOUNT_SETTINGS, titleKey: "routes.accountSettings" },
] as const;

const PUBLIC_ROUTE_TITLES = [
    { path: ROUTES.LOGIN, titleKey: "auth.signInTitle" },
    { path: ROUTES.REGISTER, titleKey: "auth.createAccountTitle" },
    { path: ROUTES.FORGOT_PASSWORD, titleKey: "auth.resetPasswordTitle" },
    { path: ROUTES.RESET_PASSWORD, titleKey: "auth.newPasswordTitle" },
] as const;

export const getPageTitle = (pathname: string = window.location.pathname) => {
    for (const route of ROUTE_TITLES) {
        if (matchPath({ path: route.path, end: true }, pathname)) {
            return i18n.t(route.titleKey);
        }
    }
    return i18n.t("routes.dashboard");
};

export const getDocumentTitle = (pathname: string = window.location.pathname) => {
    if (pathname === ROUTES.HOME) {
        return "SyncoMir";
    }
    for (const route of PUBLIC_ROUTE_TITLES) {
        if (matchPath({ path: route.path, end: true }, pathname)) {
            return `${i18n.t(route.titleKey)} — SyncoMir`;
        }
    }
    return `${getPageTitle(pathname)} — SyncoMir`;
};
