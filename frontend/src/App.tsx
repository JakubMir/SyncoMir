import {BrowserRouter, Navigate, Outlet, Route, Routes} from 'react-router-dom';
import Navbar from "@/components/layout/navbar.tsx";
import LandingPage from "@/pages/landing-page.tsx";
import LoginPage from "@/pages/login-page.tsx";
import {ROUTES} from "@/config/routes.ts";
import RegisterPage from "@/pages/register-page.tsx";
import {ProtectedRoute} from "@/components/auth/protected-route.tsx";
import {PublicRoute} from "@/components/auth/public-route.tsx";
import ForgotPasswordPage from "@/pages/forgot-password-page.tsx";
import ResetPasswordPage from "@/pages/reset-password-page.tsx";
import OverviewPage from "@/pages/dashboard/overview-page.tsx";
import DashboardLayout from "@/components/layout/dashboard-layout.tsx";
import ComingSoonPage from "@/pages/coming-soon-page.tsx";
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import WorkspaceSettingsPage from "@/pages/dashboard/workspace-settings-page.tsx";

const PublicLayout = () => (<>
    <Navbar/>
    <Outlet/>
</>);

const ProtectedDashboardLayout = () => (
    <DashboardLayout>
        <Outlet />
    </DashboardLayout>
);

// Init Query client with caching rules
const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            refetchOnWindowFocus: false, // Disable refetch on changing browser tabs - note for me bcs I'm stupid lol
            staleTime: 1000 * 60 * 5, // Refetch after 5 mins
        },
    },
});

function App() {
    return (<QueryClientProvider client={queryClient}>
            <BrowserRouter>
                <div className="flex flex-col min-h-screen bg-background text-foreground antialiased">
                    <main className="flex-1 flex flex-col">
                        <Routes>
                            <Route path='*' element={<Navigate to={ROUTES.HOME} replace/>}/>
                            <Route path={ROUTES.COMING_SOON} element={<ComingSoonPage/>}/>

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
                                    <Route path={ROUTES.WORKSPACE_SETTINGS} element={<WorkspaceSettingsPage/>} />
                                </Route>
                            </Route>
                        </Routes>
                    </main>
                </div>
            </BrowserRouter>
        </QueryClientProvider>)
}

export default App