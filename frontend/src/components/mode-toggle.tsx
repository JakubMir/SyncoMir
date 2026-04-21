import { useTheme } from "./theme-provider"
import { Button } from "@/components/ui/button"
import {Moon, Sun} from "lucide-react";

export function ModeToggle() {
    const { theme, setTheme } = useTheme()

    function toggleTheme(){
        setTheme(theme === "dark" ? "light" : "dark");
    }

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
        >
            {theme === "dark" ? <Sun /> : <Moon />}
        </Button>
    )
}