import { useTheme } from "@/components/theme-context"
import { useTranslation } from "react-i18next"

export function Logo() {
    const { resolvedTheme } = useTheme()
    const { t } = useTranslation()

    const logoSrc = resolvedTheme === "dark" ? "/logo-dark.png" : "/logo-light.png";

    return (
        <img
            src={logoSrc}
            alt={t("common.logoAlt")}
            width={32}
            height={32}
            className="h-full w-full object-contain transition-opacity duration-300"
        />
    )
}
