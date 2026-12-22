import { useTranslation } from "react-i18next";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-context";
import { Button } from "@/components/ui/button";

export function ModeToggle() {
    const { resolvedTheme, setTheme } = useTheme();
    const { t } = useTranslation();

    function toggleTheme() {
        setTheme(resolvedTheme === "dark" ? "light" : "dark");
    }

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={resolvedTheme === "dark" ? t("common.switchToLight") : t("common.switchToDark")}
        >
            {resolvedTheme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </Button>
    );
}
