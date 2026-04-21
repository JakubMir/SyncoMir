import {Button} from "@/components/ui/button.tsx";
import {Link} from "react-router-dom"
import {ModeToggle} from "@/components/mode-toggle.tsx";
import {ROUTES} from "@/config/routes.ts";

function Navbar(){

    return <header className="flex items-center justify-between px-8 py-2  backdrop-blur-md sticky top-0 z-50">
        <Link to={ROUTES.HOME} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <span className="text-xl font-bold tracking-tight">SyncoMir</span>
        </Link>

        <div className="flex items-center gap-4">
            <ModeToggle />
            <Button variant="ghost" asChild className="font-medium text-muted-foreground hover:text-foreground">
                <Link to={ROUTES.LOGIN}>Sign In</Link>
            </Button>
        </div>
    </header>
}

export default Navbar