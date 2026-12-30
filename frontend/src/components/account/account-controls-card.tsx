import { EllipsisVertical, GripVertical, PanelLeft, PanelRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { type ControlsSide, useTheme } from "@/components/theme-context";
import { cn } from "@/lib/utils";

interface SideOption {
    value: ControlsSide;
    labelKey: "account.controlsLeft" | "account.controlsRight";
    icon: typeof PanelLeft;
}

const SIDE_OPTIONS: SideOption[] = [
    { value: "left", labelKey: "account.controlsLeft", icon: PanelLeft },
    { value: "right", labelKey: "account.controlsRight", icon: PanelRight },
];

export function AccountControlsCard() {
    const { t } = useTranslation();
    const { controlsSide, setControlsSide, tapItemToAct, setTapItemToAct } = useTheme();
    const isRight = controlsSide === "right";

    return (
        <Card className="border-border/60 shadow-sm">
            <CardHeader>
                <CardTitle>{t("account.controlsTitle")}</CardTitle>
                <CardDescription>{t("account.controlsDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-3">
                    <Label id="controls-side-label" className="text-sm font-medium">
                        {t("account.controlsSideLabel")}
                    </Label>
                    <div
                        role="radiogroup"
                        aria-labelledby="controls-side-label"
                        className="grid grid-cols-2 gap-2.5"
                    >
                        {SIDE_OPTIONS.map((option) => {
                            const Icon = option.icon;
                            const selected = controlsSide === option.value;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    onClick={() => setControlsSide(option.value)}
                                    className={cn(
                                        "select-none flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-w-0",
                                        selected
                                            ? "border-primary bg-primary/10 text-foreground"
                                            : "border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                                    )}
                                >
                                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span className="truncate">{t(option.labelKey)}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Non-interactive live preview so users immediately see how items reorganize */}
                    <div className="space-y-1.5 pt-1" aria-hidden="true">
                        <span className="text-[0.6875rem] font-medium uppercase tracking-wider text-muted-foreground select-none">
                            {t("account.controlsPreviewLabel")}
                        </span>
                        <div className="pointer-events-none select-none rounded-xl border border-dashed border-border/70 bg-muted/20 p-3 opacity-80">
                            <div className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-card px-3 py-2.5">
                                {isRight ? (
                                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground">
                                        <EllipsisVertical className="size-4" />
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <GripVertical className="size-4 text-muted-foreground/60" />
                                        <span className="size-4.5 rounded-[5px] border border-muted-foreground/50 bg-background" />
                                    </div>
                                )}

                                <div
                                    className={cn(
                                        "flex-1 min-w-0 rounded-md px-1.5 py-0.5 transition-colors",
                                        tapItemToAct && "bg-primary/10 ring-1 ring-primary/30"
                                    )}
                                >
                                    <p className="text-sm font-medium text-foreground truncate">
                                        {t("account.controlsPreviewItem")}
                                    </p>
                                    <p className="text-xs text-muted-foreground truncate">
                                        {tapItemToAct
                                            ? t("account.controlsPreviewTapHint")
                                            : t("account.controlsPreviewNote")}
                                    </p>
                                </div>

                                {isRight ? (
                                    <div className="flex items-center gap-2 shrink-0">
                                        <span className="size-4.5 rounded-[5px] border border-muted-foreground/50 bg-background" />
                                        <GripVertical className="size-4 text-muted-foreground/60" />
                                    </div>
                                ) : (
                                    <div className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground">
                                        <EllipsisVertical className="size-4" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex items-start justify-between gap-4 rounded-lg border border-border/70 bg-muted/20 p-3.5 min-w-0">
                    <div className="space-y-0.5 min-w-0">
                        <Label htmlFor="tap-item-to-act" className="text-sm font-medium cursor-pointer select-none">
                            {t("account.tapItemLabel")}
                        </Label>
                        <p id="tap-item-to-act-desc" className="text-xs text-muted-foreground leading-relaxed">
                            {t("account.tapItemDesc")}
                        </p>
                    </div>
                    <Switch
                        id="tap-item-to-act"
                        checked={tapItemToAct}
                        onCheckedChange={setTapItemToAct}
                        aria-describedby="tap-item-to-act-desc"
                    />
                </div>
            </CardContent>
        </Card>
    );
}
