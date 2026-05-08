import {Button} from "@/components/ui/button.tsx";
import {Link} from "react-router-dom";
import {ROUTES} from "@/config/routes.ts";
import {AppIcon} from "@/components/app-icon.tsx";

function Hero(){
    return <section className="flex flex-col flex-1 items-center justify-center px-4 py-24 text-center">
        <div className="bg-primary/10 p-3 rounded-2xl mb-6">
            <AppIcon icon={{type: "iconify", icon: "mdi:account-group"}} className="text-primary w-10 h-10"/>
        </div>

        <h1 className="text-5xl md:text-6xl font-extrabold text-foreground tracking-tight mb-4">
            Manage your home <span className="text-primary">together</span>
        </h1>

        <p className="text-muted-foreground text-lg max-w-lg mb-8 leading-relaxed">
            Organize your household, manage members, and stay on top of everything important in one place.
            Built for modern living.
        </p>

        <div className="flex flex-col gap-3 w-full max-w-xs">
            <Button size="lg" asChild className="px-8 font-semibold dark:text-foreground hover:bg-primary/80">
                <Link to={ROUTES.DASHBOARD}>
                    Create Workspace
                </Link>
            </Button>
        </div>
    </section>
}

export default Hero