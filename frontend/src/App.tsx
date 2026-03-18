import { Button } from "@/components/ui/button"
import HomeIcon from '@mui/icons-material/Home';
import GroupsIcon from '@mui/icons-material/Groups';

function App() {
    return (
        <div className="flex flex-col min-h-screen bg-zinc-50 font-sans antialiased">
            {/* Header */}
            <header className="flex items-center justify-between px-8 py-4 border-b border-zinc-200 bg-white">
                <div className="flex items-center gap-2">
                    <HomeIcon className="text-blue-600" />
                    <span className="text-xl font-bold tracking-tight text-zinc-900">HomeSync</span>
                </div>
                <Button variant="ghost" className="text-zinc-600 font-medium">Sign In</Button>
            </header>

            {/* Hero Section */}
            <main className="flex flex-col flex-1 items-center justify-center px-4 text-center">
                <div className="bg-blue-50 p-3 rounded-2xl mb-6">
                    <GroupsIcon className="text-blue-600" fontSize="large" />
                </div>

                <h1 className="text-5xl font-extrabold text-zinc-900 tracking-tight mb-4">
                    Manage your home <span className="text-blue-600">together</span>
                </h1>

                <p className="text-zinc-500 text-lg max-w-lg mb-8 leading-relaxed">
                    Organize your household, manage members, and stay on top of everything important in one place.
                    The simple tool for modern families and roommates.
                </p>

                <div className="flex flex-col gap-3 w-full max-w-xs">
                    <Button size="lg" className="px-8 font-bold">
                        Create Workspace
                    </Button>
                    <Button size="lg" variant="outline" className="px-8 font-semibold  text-zinc-700">
                        How it works
                    </Button>
                </div>
            </main>
        </div>
    )
}

export default App