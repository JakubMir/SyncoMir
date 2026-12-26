import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { type DisplayScale, type Theme, useTheme } from "@/components/theme-context";
import { cn } from "@/lib/utils";

interface ScaleOption {
    value: DisplayScale;
    labelKey: "account.scaleCompact" | "account.scaleDefault" | "account.scaleLarge";
    sampleSizeClass: string;
}

const SCALE_OPTIONS: ScaleOption[] = [
    { value: "compact", labelKey: "account.scaleCompact", sampleSizeClass: "text-[14px]" },
    { value: "default", labelKey: "account.scaleDefault", sampleSizeClass: "text-[16px]" },
    { value: "large", labelKey: "account.scaleLarge", sampleSizeClass: "text-[19px]" },
];

interface ThemeOption {
    value: Theme;
    labelKey: "account.themeSystem" | "account.themeLight" | "account.themeDark";
    icon: typeof Monitor;
}

const THEME_OPTIONS: ThemeOption[] = [
    { value: "system", labelKey: "account.themeSystem", icon: Monitor },
    { value: "light", labelKey: "account.themeLight", icon: Sun },
    { value: "dark", labelKey: "account.themeDark", icon: Moon },
];

export function AccountAppearanceCard() {
    const { t } = useTranslation();
    const { theme, setTheme, displayScale, setDisplayScale } = useTheme();

    return (
        <Card className="border-border/60 shadow-sm">
            <CardHeader>
                <CardTitle>{t("account.appearanceTitle")}</CardTitle>
                <CardDescription>{t("account.appearanceDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-2.5">
                    <Label id="display-size-label" className="text-sm font-medium">
                        {t("account.displaySizeLabel")}
                    </Label>
                    <div
                        role="radiogroup"
                        aria-labelledby="display-size-label"
                        className="grid grid-cols-3 gap-2 sm:gap-2.5"
                    >
                        {SCALE_OPTIONS.map((option) => {
                            const selected = displayScale === option.value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    onClick={() => setDisplayScale(option.value)}
                                    className={cn(
                                        "select-none flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-3 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-w-0",
                                        selected
                                            ? "border-primary bg-primary/10 text-foreground"
                                            : "border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "font-semibold leading-none h-6 flex items-center",
                                            option.sampleSizeClass
                                        )}
                                        aria-hidden="true"
                                    >
                                        Aa
                                    </span>
                                    <span className="text-xs sm:text-sm font-medium text-foreground max-w-full truncate">
                                        {t(option.labelKey)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {t("account.displaySizeHint")}
                    </p>
                </div>

                <div className="space-y-2.5">
                    <Label id="theme-label" className="text-sm font-medium">
                        {t("account.themeLabel")}
                    </Label>
                    <div
                        role="radiogroup"
                        aria-labelledby="theme-label"
                        className="grid grid-cols-3 gap-2 sm:gap-2.5"
                    >
                        {THEME_OPTIONS.map((option) => {
                            const Icon = option.icon;
                            const selected = theme === option.value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    onClick={() => setTheme(option.value)}
                                    className={cn(
                                        "select-none flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 rounded-lg border px-2 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-w-0",
                                        selected
                                            ? "border-primary bg-primary/10 text-foreground"
                                            : "border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                                    )}
                                >
                                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span className="max-w-full truncate">{t(option.labelKey)}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
