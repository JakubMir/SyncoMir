import { createContext, use } from "react"

export type Theme = "dark" | "light" | "system"
export type ResolvedTheme = "dark" | "light"
export type DisplayScale = "compact" | "default" | "large"

export const DISPLAY_SCALE_STORAGE_KEY = "syncomir-display-scale"

export function readStoredDisplayScale(
    storageKey = DISPLAY_SCALE_STORAGE_KEY,
    fallback: DisplayScale = "default"
): DisplayScale {
    try {
        const stored = localStorage.getItem(storageKey)
        if (stored === "compact" || stored === "default" || stored === "large") {
            return stored
        }
    } catch {
        // Ignore storage errors in private browsing / restricted environments
    }
    return fallback
}

export function applyDisplayScale(scale: DisplayScale): void {
    if (typeof document === "undefined") return
    document.documentElement.dataset.scale = scale
}

export interface ThemeProviderState {
    theme: Theme
    resolvedTheme: ResolvedTheme
    setTheme: (theme: Theme) => void
    displayScale: DisplayScale
    setDisplayScale: (scale: DisplayScale) => void
}

const initialState: ThemeProviderState = {
    theme: "system",
    resolvedTheme: "light",
    setTheme: () => null,
    displayScale: "default",
    setDisplayScale: () => null,
}

export const ThemeProviderContext = createContext<ThemeProviderState>(initialState)

export const useTheme = () => {
    const context = use(ThemeProviderContext)

    if (context === undefined)
        throw new Error("useTheme must be used within a ThemeProvider")

    return context
}
