import { useTheme } from "@/components/theme-context"

export function Logo() {
    const { resolvedTheme } = useTheme()

    const logoSrc = resolvedTheme === "dark" ? "/logo-dark.png" : "/logo-light.png";

    return (
        <img
            src={logoSrc}
            alt="SyncoMir Logo"
            width={32}
            height={32}
            className="h-full w-full object-contain transition-opacity duration-300"
        />
    )
}
