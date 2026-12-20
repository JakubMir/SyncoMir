import { useTheme } from "@/components/theme-context"

export function Logo() {
    const { resolvedTheme } = useTheme()

    const logoSrc = resolvedTheme === "dark" ? "/logo-dark.svg" : "/logo-light.svg";

    return (
        <img
            src={logoSrc}
            alt="SyncoMir Logo"
            width={140}
            height={36}
            className="h-full w-full object-contain transition-opacity duration-300"
        />
    )
}