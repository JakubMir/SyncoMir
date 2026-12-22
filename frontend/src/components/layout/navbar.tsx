import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button.tsx";
import { ModeToggle } from "@/components/mode-toggle.tsx";
import { LanguageToggle } from "@/components/language-toggle.tsx";
import { ROUTES } from "@/config/routes.ts";

function Navbar() {
    const { t } = useTranslation();

    return (
        <header className="flex items-center justify-between px-8 py-2 backdrop-blur-md sticky top-0 z-50">
            <Link to={ROUTES.HOME} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <span className="text-xl font-bold tracking-tight">SyncoMir</span>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
                <LanguageToggle />
                <ModeToggle />
                <Button variant="ghost" asChild className="font-medium text-muted-foreground hover:text-foreground">
                    <Link to={ROUTES.LOGIN}>{t("nav.signIn")}</Link>
                </Button>
            </div>
        </header>
    );
}

export default Navbar;
