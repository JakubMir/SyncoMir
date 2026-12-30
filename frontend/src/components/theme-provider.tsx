import { useEffect, useState } from "react"
import {
    applyDisplayScale,
    CONTROLS_SIDE_STORAGE_KEY,
    type ControlsSide,
    DISPLAY_SCALE_STORAGE_KEY,
    type DisplayScale,
    readStoredControlsSide,
    readStoredDisplayScale,
    readStoredTapItemToAct,
    type ResolvedTheme,
    TAP_ITEM_TO_ACT_STORAGE_KEY,
    type Theme,
    ThemeProviderContext,
    type ThemeProviderState,
} from "./theme-context"

interface ThemeProviderProps {
    children: React.ReactNode
    defaultTheme?: Theme
    defaultScale?: DisplayScale
    storageKey?: string
    scaleStorageKey?: string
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
                                  defaultScale = "default",
                                  storageKey = "syncomir-theme",
                                  scaleStorageKey = DISPLAY_SCALE_STORAGE_KEY,
                                  ...props
                              }: ThemeProviderProps) {
    const [theme, setTheme] = useState<Theme>(() => readStoredTheme(storageKey, defaultTheme))
    const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme)
    const [displayScale, setDisplayScaleState] = useState<DisplayScale>(() =>
        readStoredDisplayScale(scaleStorageKey, defaultScale)
    )
    const [controlsSide, setControlsSideState] = useState<ControlsSide>(() =>
        readStoredControlsSide(CONTROLS_SIDE_STORAGE_KEY, "left")
    )
    const [tapItemToAct, setTapItemToActState] = useState<boolean>(() =>
        readStoredTapItemToAct(TAP_ITEM_TO_ACT_STORAGE_KEY, false)
    )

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

    useEffect(() => {
        applyDisplayScale(displayScale)
    }, [displayScale])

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
        displayScale,
        setDisplayScale: (nextScale: DisplayScale) => {
            try {
                localStorage.setItem(scaleStorageKey, nextScale)
            } catch {
                // Ignore storage errors
            }
            setDisplayScaleState(nextScale)
        },
        controlsSide,
        setControlsSide: (nextSide: ControlsSide) => {
            try {
                localStorage.setItem(CONTROLS_SIDE_STORAGE_KEY, nextSide)
            } catch {
                // Ignore storage errors
            }
            setControlsSideState(nextSide)
        },
        tapItemToAct,
        setTapItemToAct: (nextEnabled: boolean) => {
            try {
                localStorage.setItem(TAP_ITEM_TO_ACT_STORAGE_KEY, String(nextEnabled))
            } catch {
                // Ignore storage errors
            }
            setTapItemToActState(nextEnabled)
        },
    }

    return (
        <ThemeProviderContext {...props} value={value}>
            {children}
        </ThemeProviderContext>
    )
}