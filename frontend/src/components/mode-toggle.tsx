import { useTheme } from "./theme-provider"
import { Button } from "@/components/ui/button"
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';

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
            {theme === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
        </Button>
    )
}