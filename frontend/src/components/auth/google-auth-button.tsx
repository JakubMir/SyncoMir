import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useGoogleLogin } from "@react-oauth/google";
import { authService } from "@/services/authService";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { getSafeRedirectPath } from "@/lib/utils";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useTranslation } from "react-i18next";

interface GoogleAuthButtonProps {
    onError: (message: string) => void;
    inviteToken?: string | null;
    disabled?: boolean;
    onLoadingChange?: (loading: boolean) => void;
}

export function GoogleAuthButton({
    onError,
    inviteToken,
    disabled = false,
    onLoadingChange,
}: GoogleAuthButtonProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = getSafeRedirectPath(
        (location.state as { from?: { pathname?: string } } | null)?.from?.pathname,
        ROUTES.DASHBOARD
    );
    const [isLoading, setIsLoading] = useState(false);

    const updateLoading = (next: boolean) => {
        setIsLoading(next);
        onLoadingChange?.(next);
    };

    const googleLogin = useGoogleLogin({
        onSuccess: async (tokenResponse) => {
            try {
                updateLoading(true);
                await authService.loginWithGoogle(tokenResponse.access_token, inviteToken ?? undefined);
                navigate(redirectTo, { replace: true });
            } catch (error) {
                console.error("Google login failed on backend", error);
                onError(
                    getAuthErrorMessage(error, t("auth.googleAuthFailed"), {
                        403: t("auth.googleInviteEmailMismatch"),
                    })
                );
                updateLoading(false);
            }
        },
        onError: () => {
            console.error("Google login popup failed/closed");
            onError(t("auth.googleAuthInterrupted"));
            updateLoading(false);
        },
        onNonOAuthError: () => {
            // Popup closed or blocked by user — release loading lock cleanly without showing an error
            updateLoading(false);
        },
    });

    const handleClick = () => {
        if (disabled || isLoading) return;
        updateLoading(true);
        googleLogin();
    };

    return (
        <Button
            variant="outline"
            type="button"
            onClick={handleClick}
            disabled={disabled || isLoading}
            className="w-full flex items-center justify-center gap-1 cursor-pointer"
        >
            <img src="/google.svg" alt="Google" width={20} height={20} className="h-5 w-5" />
            {isLoading ? t("auth.signingIn") : "Google"}
        </Button>
    );
}