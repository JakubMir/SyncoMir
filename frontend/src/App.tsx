import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';
import { refreshAccessToken } from '@/api/api';
import { useAuthStore } from '@/store/authStore';
import Navbar from "@/components/layout/navbar.tsx";
import LandingPage from "@/pages/landing-page.tsx";
import LoginPage from "@/pages/login-page.tsx";
import { getDocumentTitle, ROUTES } from "@/config/routes.ts";
import RegisterPage from "@/pages/register-page.tsx";
import { ProtectedRoute } from "@/components/auth/protected-route.tsx";
import { PublicRoute } from "@/components/auth/public-route.tsx";
import DashboardLayout from "@/components/layout/dashboard-layout.tsx";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client.ts";
import WorkspaceGuard from "@/components/workspace/workspace-guard.tsx";
import GroupGuard from "@/components/group/group-guard.tsx";
import ErrorBoundary from "@/components/error-boundary.tsx";
import { Toaster } from "sonner";
import { useTheme } from "@/components/theme-context";

// Code-split heavier dashboard and secondary routes (bundle-dynamic-imports)
const ForgotPasswordPage = lazy(() => import("@/pages/forgot-password-page.tsx"));
const ResetPasswordPage = lazy(() => import("@/pages/reset-password-page.tsx"));
const OverviewPage = lazy(() => import("@/pages/dashboard/overview-page.tsx"));
const WorkspaceOverviewPage = lazy(() => import("@/pages/dashboard/workspace-overview-page"));
const WorkspaceSettingsPage = lazy(() => import("@/pages/dashboard/workspace-settings-page.tsx"));
const TasksPage = lazy(() => import("@/pages/dashboard/tasks-page.tsx"));
const ShopItemsPage = lazy(() => import("@/pages/dashboard/shop-items-page.tsx"));
const MealsPage = lazy(() => import("@/pages/dashboard/meals-page.tsx"));
const GroupOverviewPage = lazy(() => import("@/pages/dashboard/group-overview-page.tsx"));
const GroupSettingsPage = lazy(() => import("@/pages/dashboard/group-settings-page.tsx"));
const GroupTasksPage = lazy(() => import("@/pages/dashboard/group-tasks-page.tsx"));
const GroupShopItemsPage = lazy(() => import("@/pages/dashboard/group-shop-items-page.tsx"));
const GroupMealsPage = lazy(() => import("@/pages/dashboard/group-meals-page.tsx"));
const RecipesPage = lazy(() => import("@/pages/dashboard/recipes-page.tsx"));
const RecipeEditorPage = lazy(() => import("@/pages/dashboard/recipe-editor-page.tsx"));
const AccountSettingsPage = lazy(() => import("@/pages/dashboard/account-settings-page.tsx"));

const RouteFallback = () => (
    <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
    </div>
);

const PublicLayout = () => (<>
    <Navbar/>
    <Outlet/>
</>);

const ProtectedDashboardLayout = () => (
    <DashboardLayout>
        <Suspense fallback={<RouteFallback />}>
            <Outlet />
        </Suspense>
    </DashboardLayout>
);

// Keeps browser tab title in sync with both route navigation and runtime language switches
const DocumentTitleSync = () => {
    const { pathname } = useLocation();
    const { i18n } = useTranslation();

    useEffect(() => {
        document.title = getDocumentTitle(pathname);
    }, [pathname, i18n.language]);

    return null;
};

function App() {
    const { theme } = useTheme();
    const isAuthInitialized = useAuthStore((state) => state.isAuthInitialized);

    // Restore in-memory session once on initial page load using the HttpOnly refresh cookie
    useEffect(() => {
        if (!useAuthStore.getState().isAuthInitialized) {
            void refreshAccessToken();
        }
    }, []);

    // Dismiss standalone PWA launch splash once initial auth bootstrap completes (with a failsafe timeout)
    useEffect(() => {
        const dismissSplash = () => {
            const splash = document.getElementById("pwa-splash");
            if (!splash || splash.classList.contains("pwa-splash--hide")) return;
            splash.classList.add("pwa-splash--hide");
            window.setTimeout(() => splash.remove(), 260);
        };

        if (isAuthInitialized) {
            dismissSplash();
            return;
        }

        const failsafeTimer = window.setTimeout(dismissSplash, 3000);
        return () => window.clearTimeout(failsafeTimer);
    }, [isAuthInitialized]);

    return (<ErrorBoundary><QueryClientProvider client={queryClient}>
            <BrowserRouter>
                <DocumentTitleSync />
                <div className="flex flex-col min-h-dvh bg-background text-foreground antialiased">
                    <div className="flex-1 flex flex-col">
                        <Suspense fallback={<RouteFallback />}>
                            <Routes>
                                <Route path='*' element={<Navigate to={ROUTES.HOME} replace/>}/>

                                {/*PUBLIC ROUTES*/}
                                <Route element={<PublicRoute/>}>
                                    <Route element={<PublicLayout/>}>
                                        <Route path={ROUTES.HOME} element={<LandingPage/>}/>
                                        <Route path={ROUTES.LOGIN} element={<LoginPage/>}/>
                                        <Route path={ROUTES.REGISTER} element={<RegisterPage/>}/>
                                        <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage/>}/>
                                        <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage/>}/>
                                    </Route>
                                </Route>

                                {/*PROTECTED ROUTES*/}
                                <Route element={<ProtectedRoute/>}>
                                    <Route element={<ProtectedDashboardLayout/>}>
                                        <Route path={ROUTES.DASHBOARD} element={<OverviewPage/>} />
                                        <Route path={ROUTES.RECIPES} element={<RecipesPage />} />
                                        <Route path={ROUTES.RECIPES_NEW} element={<RecipeEditorPage />} />
                                        <Route path={ROUTES.RECIPES_EDIT} element={<RecipeEditorPage />} />
                                        <Route path={ROUTES.ACCOUNT_SETTINGS} element={<AccountSettingsPage />} />

                                        <Route element={<WorkspaceGuard/>}>
                                            <Route path={ROUTES.WORKSPACE_OVERVIEW} element={<WorkspaceOverviewPage />} />
                                            <Route path={ROUTES.WORKSPACE_SETTINGS} element={<WorkspaceSettingsPage/>} />
                                            <Route path={ROUTES.WORKSPACE_TASKS} element={<TasksPage/>} />
                                            <Route path={ROUTES.WORKSPACE_SHOP_ITEMS} element={<ShopItemsPage/>} />
                                            <Route path={ROUTES.WORKSPACE_MEALS} element={<MealsPage/>} />
                                        </Route>

                                        <Route element={<GroupGuard/>}>
                                            <Route path={ROUTES.GROUP_OVERVIEW} element={<GroupOverviewPage />} />
                                            <Route path={ROUTES.GROUP_SETTINGS} element={<GroupSettingsPage />} />
                                            <Route path={ROUTES.GROUP_TASKS} element={<GroupTasksPage />} />
                                            <Route path={ROUTES.GROUP_SHOP_ITEMS} element={<GroupShopItemsPage />} />
                                            <Route path={ROUTES.GROUP_MEALS} element={<GroupMealsPage />} />
                                        </Route>
                                    </Route>
                                </Route>
                            </Routes>
                        </Suspense>
                    </div>
                </div>

                {/* Must use !important to apply tailwind styles correctly as said in Sonner docs */}
                <Toaster
                    position="top-center"
                    theme={theme}
                    swipeDirections={["right"]}
                    toastOptions={{
                        classNames: {
                            toast: "!bg-card !text-card-foreground !border !border-border !shadow-lg font-sans",
                            description: "!text-muted-foreground",
                            actionButton: "!bg-primary !text-white font-medium !border-none hover:!bg-primary/90 transition-colors cursor-pointer",
                            cancelButton: "!bg-muted !text-muted-foreground font-medium !border-none hover:!bg-muted/80 transition-colors cursor-pointer",
                        }
                    }}
                />
            </BrowserRouter>
        </QueryClientProvider></ErrorBoundary>)
}

export default App