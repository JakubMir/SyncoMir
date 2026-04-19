import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom';
import Navbar from "@/components/layout/navbar.tsx";
import LandingPage from "@/pages/landing-page.tsx";
import LoginPage from "@/pages/login-page.tsx";
import {ROUTES} from "@/config/routes.ts";
import RegisterPage from "@/pages/register-page.tsx";
import {ProtectedRoute} from "@/components/auth/protected-route.tsx";
import {PublicRoute} from "@/components/auth/public-route.tsx";
import ForgotPasswordPage from "@/pages/forgot-password-page.tsx";
import ResetPasswordPage from "@/pages/reset-password-page.tsx";

function App() {
    return (
        <BrowserRouter>
            <div className="flex flex-col min-h-screen bg-background text-foreground antialiased">
                <Navbar />
                <main className="flex-1 flex flex-col">
                    <Routes>
                        <Route path='*' element={<Navigate to={ROUTES.HOME} replace />} />

                        {/*PUBLIC ROUTES*/}
                        <Route element={<PublicRoute />}>
                            <Route path={ROUTES.HOME} element={<LandingPage/>}/>
                            <Route path={ROUTES.LOGIN} element={<LoginPage/>}/>
                            <Route path={ROUTES.REGISTER} element={<RegisterPage/>}/>
                            <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage/>}/>
                            <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage/>}/>
                        </Route>

                        {/*PROTECTED ROUTES*/}
                        <Route element={<ProtectedRoute />}>
                            <Route path={ROUTES.DASHBOARD} element={<RegisterPage/>}/>
                        </Route>
                    </Routes>
                </main>
            </div>
        </BrowserRouter>
    )
}

export default App