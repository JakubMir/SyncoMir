import { createContext, use } from "react"

export type Theme = "dark" | "light" | "system"
export type ResolvedTheme = "dark" | "light"
export type DisplayScale = "compact" | "default" | "large"
export type ControlsSide = "left" | "right"

export const DISPLAY_SCALE_STORAGE_KEY = "syncomir-display-scale"
export const CONTROLS_SIDE_STORAGE_KEY = "syncomir-controls-side"
export const TAP_ITEM_TO_ACT_STORAGE_KEY = "syncomir-tap-item-to-act"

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

export function readStoredControlsSide(
    storageKey = CONTROLS_SIDE_STORAGE_KEY,
    fallback: ControlsSide = "left"
): ControlsSide {
    try {
        const stored = localStorage.getItem(storageKey)
        if (stored === "left" || stored === "right") {
            return stored
        }
    } catch {
        // Ignore storage errors
    }
    return fallback
}

export function readStoredTapItemToAct(
    storageKey = TAP_ITEM_TO_ACT_STORAGE_KEY,
    fallback = false
): boolean {
    try {
        const stored = localStorage.getItem(storageKey)
        if (stored === "true") return true
        if (stored === "false") return false
    } catch {
        // Ignore storage errors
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
    controlsSide: ControlsSide
    setControlsSide: (side: ControlsSide) => void
    tapItemToAct: boolean
    setTapItemToAct: (enabled: boolean) => void
}

const initialState: ThemeProviderState = {
    theme: "system",
    resolvedTheme: "light",
    setTheme: () => null,
    displayScale: "default",
    setDisplayScale: () => null,
    controlsSide: "left",
    setControlsSide: () => null,
    tapItemToAct: false,
    setTapItemToAct: () => null,
}

export const ThemeProviderContext = createContext<ThemeProviderState>(initialState)

export const useTheme = () => {
    const context = use(ThemeProviderContext)

    if (context === undefined)
        throw new Error("useTheme must be used within a ThemeProvider")

    return context
}
