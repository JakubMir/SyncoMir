import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from "@/components/layout/navbar.tsx";
import LandingPage from "@/pages/landing-page.tsx";
import AuthPage from "@/pages/auth-page.tsx";

function App() {
    return (
        <BrowserRouter>
            <div className="flex flex-col min-h-screen bg-background text-foreground antialiased transition-colors duration-300">
                <Navbar />
                <main className="flex-1 flex flex-col">
                    <Routes>
                        <Route path="/" element={<LandingPage/>}/>
                        <Route path="/login" element={<AuthPage/>}/>
                    </Routes>
                </main>
            </div>
        </BrowserRouter>
    )
}

export default App