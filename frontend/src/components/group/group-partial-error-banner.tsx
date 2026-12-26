import { AlertTriangle, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button.tsx";

interface GroupPartialErrorBannerProps {
    hasPartialError: boolean;
    onRetry: () => void;
}

export function GroupPartialErrorBanner({
    hasPartialError,
    onRetry,
}: GroupPartialErrorBannerProps) {
    const { t } = useTranslation();

    if (!hasPartialError) return null;

    return (
        <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-foreground"
        >
            <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                <span>{t("groups.partialLoadWarning")}</span>
            </div>
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="h-7 text-xs gap-1.5 cursor-pointer"
            >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {t("common.tryAgain")}
            </Button>
        </div>
    );
}
