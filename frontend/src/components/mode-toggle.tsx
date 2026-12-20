import { useTheme } from "./theme-context"
import { Button } from "@/components/ui/button"
import {Moon, Sun} from "lucide-react";

export function ModeToggle() {
    const { resolvedTheme, setTheme } = useTheme()

    function toggleTheme(){
        setTheme(resolvedTheme === "dark" ? "light" : "dark");
    }

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
            {resolvedTheme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </Button>
    )
}