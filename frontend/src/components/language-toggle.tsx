import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { getCurrentLanguage } from "@/i18n";

export function LanguageToggle() {
    const { i18n, t } = useTranslation();
    const currentLang = getCurrentLanguage();
    const nextLang = currentLang === "cs" ? "en" : "cs";

    return (
        <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void i18n.changeLanguage(nextLang)}
            aria-label={t("common.switchLanguage")}
            className="h-9 px-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground cursor-pointer"
        >
            {currentLang === "cs" ? "CZ" : "EN"}
        </Button>
    );
}
