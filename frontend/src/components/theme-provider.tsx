import { useEffect, useState } from "react"
import {
    type ResolvedTheme,
    type Theme,
    ThemeProviderContext,
    type ThemeProviderState,
} from "./theme-context"

interface ThemeProviderProps {
    children: React.ReactNode
    defaultTheme?: Theme
    storageKey?: string
}

const getSystemTheme = (): ResolvedTheme =>
    typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"

const readStoredTheme = (storageKey: string, fallback: Theme): Theme => {
    try {
        const stored = localStorage.getItem(storageKey) as Theme | null
        if (stored === "dark" || stored === "light" || stored === "system") {
            return stored
        }
    } catch {
        // Ignore storage errors in private browsing / restricted environments
    }
    return fallback
}

export function ThemeProvider({
                                  children,
                                  defaultTheme = "system",
                                  storageKey = "syncomir-theme",
                                  ...props
                              }: ThemeProviderProps) {
    const [theme, setTheme] = useState<Theme>(() => readStoredTheme(storageKey, defaultTheme))
    const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme)

    const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme

    useEffect(() => {
        const media = window.matchMedia("(prefers-color-scheme: dark)")
        const handleChange = () => setSystemTheme(media.matches ? "dark" : "light")
        media.addEventListener("change", handleChange)
        return () => media.removeEventListener("change", handleChange)
    }, [])

    useEffect(() => {
        const root = window.document.documentElement
        root.classList.remove("light", "dark")
        root.classList.add(resolvedTheme)
    }, [resolvedTheme])

    const value: ThemeProviderState = {
        theme,
        resolvedTheme,
        setTheme: (nextTheme: Theme) => {
            try {
                localStorage.setItem(storageKey, nextTheme)
            } catch {
                // Ignore storage errors
            }
            setTheme(nextTheme)
        },
    }

    return (
        <ThemeProviderContext {...props} value={value}>
            {children}
        </ThemeProviderContext>
    )
}