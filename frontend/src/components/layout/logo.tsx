import { useTheme } from "@/components/theme-provider.tsx"

export function Logo() {
    const { theme } = useTheme()


    const logoSrc = theme === "dark" ? "/logo-dark.svg" : "/logo-light.svg";

    return (
        <img
            src={logoSrc}
            alt="SyncoMir Logo"
            className="h-full w-full object-contain transition-opacity duration-300"
        />
    )
}